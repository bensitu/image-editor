import assert from 'node:assert/strict';
import test from 'node:test';

import { ImageEditorCore } from '../../../src/core/index.js';
import {
    overlayFoundationPlugin,
    overlayFoundationRef,
} from '../../../src/foundations/overlay/index.js';
import { transformPlugin } from '../../../src/plugins/transform/index.js';
import { fabric, makeImageDataUrl, resetEditorDom } from '../../helpers/fabric-environment.mjs';

const TEST_KIND = 'example-test:rect-overlay';
const TEST_OWNER = 'example-test:rect-plugin';

function createEditor(options = {}) {
    const ids = resetEditorDom({ containerWidth: 320, containerHeight: 240 });
    const warnings = [];
    const editor = new ImageEditorCore(fabric, {
        canvasWidth: 320,
        canvasHeight: 240,
        onWarning: (error, message) => warnings.push({ error, message }),
        ...options,
    });
    const overlay = editor.use(overlayFoundationPlugin());
    return { editor, ids, overlay, warnings };
}

function registerRectKind(overlay, options = {}) {
    const kind = overlay.registerKind({
        id: TEST_KIND,
        ownerPluginId: TEST_OWNER,
        classify: (object) => object.editorOverlayKind === TEST_KIND,
        getPersistentId: (object) => object.editorOverlayId ?? null,
        setPersistentId: (object, id) => {
            object.editorOverlayId = id;
        },
        exportByDefault: options.exportByDefault,
        persistence: {
            mode: 'persistent',
            codec: {
                type: TEST_KIND,
                version: '1.0.0',
                serialize: (object) => ({
                    left: object.left,
                    top: object.top,
                    width: object.width,
                    height: object.height,
                    scaleX: object.scaleX,
                    scaleY: object.scaleY,
                    angle: object.angle,
                    flipX: object.flipX,
                    flipY: object.flipY,
                    fill: object.fill,
                }),
                validate: (value) =>
                    typeof value === 'object' &&
                    value !== null &&
                    Number.isFinite(value.left) &&
                    Number.isFinite(value.top) &&
                    Number.isFinite(value.width) &&
                    Number.isFinite(value.height),
                deserialize:
                    options.deserialize ?? ((value, context) => new context.fabric.Rect(value)),
            },
        },
    });
    return kind;
}

function addRect(editor, id, options = {}) {
    const rect = new fabric.Rect({
        left: 24,
        top: 18,
        width: 32,
        height: 20,
        fill: '#ff3366',
        ...options,
    });
    rect.editorOverlayKind = TEST_KIND;
    rect.editorOverlayId = id;
    editor.getCanvas().add(rect);
    return rect;
}

function deferred() {
    let resolve;
    let reject;
    const promise = new Promise((resolvePromise, rejectPromise) => {
        resolve = resolvePromise;
        reject = rejectPromise;
    });
    return { promise, reject, resolve };
}

function trackImageDisposal(image) {
    const originalDispose = image.dispose.bind(image);
    let count = 0;
    image.dispose = () => {
        count += 1;
        return originalDispose();
    };
    return Object.freeze({
        get count() {
            return count;
        },
    });
}

function causeChainIncludes(root, expected, visited = new Set()) {
    if (root === expected) return true;
    if (!root || (typeof root !== 'object' && typeof root !== 'function') || visited.has(root)) {
        return false;
    }
    visited.add(root);
    if ('cause' in root && causeChainIncludes(root.cause, expected, visited)) return true;
    for (const key of ['causes', 'errors', 'rollbackErrors']) {
        if (
            Array.isArray(root[key]) &&
            root[key].some((entry) => causeChainIncludes(entry, expected, visited))
        ) {
            return true;
        }
    }
    return false;
}

function causeChainMatches(root, predicate, visited = new Set()) {
    if (predicate(root)) return true;
    if (!root || (typeof root !== 'object' && typeof root !== 'function') || visited.has(root)) {
        return false;
    }
    visited.add(root);
    if ('cause' in root && causeChainMatches(root.cause, predicate, visited)) return true;
    for (const key of ['causes', 'errors', 'rollbackErrors']) {
        if (
            Array.isArray(root[key]) &&
            root[key].some((entry) => causeChainMatches(entry, predicate, visited))
        ) {
            return true;
        }
    }
    return false;
}

function createControlledFlattenFabric(initialImage) {
    const requestReady = deferred();
    let interceptFlatten = false;
    let staticCanvasDisposals = 0;
    class ControlledFabricImage extends fabric.FabricImage {
        static fromURL(source, options = {}) {
            if (!interceptFlatten) return Promise.resolve(initialImage);
            const gate = deferred();
            const request = Object.freeze({ gate, options, source });
            requestReady.resolve(request);
            return gate.promise;
        }
    }
    class TrackingStaticCanvas extends fabric.StaticCanvas {
        async dispose() {
            staticCanvasDisposals += 1;
            return super.dispose();
        }
    }
    return Object.freeze({
        fabric: {
            ...fabric,
            FabricImage: ControlledFabricImage,
            StaticCanvas: TrackingStaticCanvas,
        },
        enableFlattenDecode() {
            interceptFlatten = true;
        },
        get staticCanvasDisposals() {
            return staticCanvasDisposals;
        },
        waitForRequest: () => requestReady.promise,
    });
}

async function createControlledFlattenEditor({ imageLoadTimeoutMs = 1_000 } = {}) {
    const ids = resetEditorDom({ containerWidth: 320, containerHeight: 240 });
    const source = makeImageDataUrl({ width: 120, height: 80 });
    const initialImage = await fabric.FabricImage.fromURL(source, {
        crossOrigin: 'anonymous',
    });
    const controlled = createControlledFlattenFabric(initialImage);
    const editor = new ImageEditorCore(controlled.fabric, {
        canvasWidth: 320,
        canvasHeight: 240,
        imageLoadTimeoutMs,
    });
    const overlay = editor.use(overlayFoundationPlugin());
    registerRectKind(overlay);
    await editor.init({ canvas: ids.canvas, canvasContainer: ids.canvasContainer });
    await editor.loadImage(source);
    addRect(editor, 'rect:controlled-flatten', { left: 12 });
    addRect(editor, 'rect:controlled-retained', { left: 92 });
    controlled.enableFlattenDecode();
    return { controlled, editor, overlay };
}

async function initializeAndLoad(editor, ids) {
    await editor.init({ canvas: ids.canvas, canvasContainer: ids.canvasContainer });
    await editor.loadImage(makeImageDataUrl({ width: 120, height: 80 }));
}

async function dispose(editor) {
    await editor.disposeAsync();
    document.body.innerHTML = '';
}

test('kind registry indexes persistent ids and isolates predicate and duplicate failures', async () => {
    const { editor, ids, overlay, warnings } = createEditor();
    const failingKind = overlay.registerKind({
        id: 'example-test:failing-kind',
        ownerPluginId: 'example-test:failing-owner',
        classify: () => {
            throw new Error('predicate failed');
        },
        getPersistentId: () => null,
        persistence: { mode: 'transient' },
    });
    const registration = registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    const first = addRect(editor, 'rect:one');
    const duplicate = addRect(editor, 'rect:one', { left: 90 });
    assert.equal(overlay.getByPersistentId('rect:one'), first);
    assert.equal(overlay.classify(first).ownerPluginId, TEST_OWNER);
    assert.equal(overlay.classify(duplicate), null);
    assert.ok(warnings.some((warning) => /predicate/.test(warning.message)));
    assert.ok(warnings.some((warning) => /already in use/.test(warning.message)));
    registration.dispose();
    assert.equal(overlay.getByPersistentId('rect:one'), null);
    failingKind.dispose();
    await dispose(editor);
});

test('selection, hidden, locked, and layer operations preserve the base-image boundary', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    const first = addRect(editor, 'rect:first', { left: 10 });
    const second = addRect(editor, 'rect:second', { left: 50 });
    const third = addRect(editor, 'rect:third', { left: 90 });

    await overlay.sendToBack('rect:third');
    assert.deepEqual(
        overlay.list({ includeLocked: true }).map((object) => object.editorOverlayId),
        ['rect:third', 'rect:first', 'rect:second'],
    );
    await overlay.bringToFront('rect:third');
    assert.equal(editor.getCanvas().getObjects()[0].editorObjectKind, 'baseImage');
    assert.deepEqual(
        overlay.list({ includeLocked: true }).map((object) => object.editorOverlayId),
        ['rect:first', 'rect:second', 'rect:third'],
    );

    const selections = [];
    const listener = overlay.onSelectionChange((state) => selections.push(state));
    overlay.select(['rect:first', 'rect:second']);
    assert.deepEqual(overlay.getSelection().ids, ['rect:first', 'rect:second']);
    await overlay.setLocked('rect:first', true);
    assert.equal(first.selectable, false);
    assert.equal(overlay.getSelection().ids.length, 0);
    await overlay.setHidden('rect:second', true);
    assert.equal(second.visible, false);
    await overlay.setHidden('rect:second', false);
    assert.equal(second.visible, true);
    assert.ok(selections.length >= 2);
    listener.dispose();
    assert.ok(third.canvas);
    await dispose(editor);
});

test('selection dispatch stops when a listener starts disposal', async () => {
    const { editor, ids, overlay, warnings } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    addRect(editor, 'rect:first');
    const events = [];
    overlay.onSelectionChange(() => {
        events.push('first');
        void editor.disposeAsync();
    });
    overlay.onSelectionChange(() => events.push('second'));

    overlay.select(['rect:first']);
    await dispose(editor);
    assert.deepEqual(events, ['first']);
    assert.deepEqual(warnings, []);
});

test('preview visibility leases remain outside classification, Snapshot, and export', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    const rect = addRect(editor, 'rect:preview-hidden', { left: 42, top: 31 });
    const snapshot = editor.saveState();
    const exported = await editor.exportImageBase64({ area: 'canvas', format: 'png' });

    const firstLease = overlay.hideForPreview(['rect:preview-hidden']);
    const secondLease = overlay.hideForPreview(['rect:preview-hidden']);
    assert.equal(rect.visible, false);
    assert.equal(overlay.classify(rect).hidden, false);
    assert.equal(overlay.list().includes(rect), true);
    assert.equal(editor.saveState(), snapshot);
    assert.equal(await editor.exportImageBase64({ area: 'canvas', format: 'png' }), exported);

    firstLease.dispose();
    assert.equal(rect.visible, false);
    secondLease.dispose();
    assert.equal(rect.visible, true);

    await overlay.setHidden('rect:preview-hidden', true);
    const hiddenLease = overlay.hideForPreview(['rect:preview-hidden']);
    hiddenLease.dispose();
    assert.equal(rect.visible, false);
    assert.equal(overlay.classify(rect).hidden, true);
    await dispose(editor);
});

test('one Overlay geometry participant applies final transform deltas in place', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    const transform = editor.use(transformPlugin({ animationDuration: 0 }));
    await initializeAndLoad(editor, ids);
    const rect = addRect(editor, 'rect:bound', { left: 40, top: 30 });
    const identity = rect;
    const beforeCenter = rect.getCenterPoint();
    await transform.scale(1.5);
    assert.equal(overlay.getByPersistentId('rect:bound'), identity);
    assert.ok(Math.abs(rect.scaleX - 1.5) < 1e-8);
    await transform.rotate(90);
    await transform.flipHorizontal();
    const afterCenter = rect.getCenterPoint();
    assert.ok(Number.isFinite(afterCenter.x) && Number.isFinite(afterCenter.y));
    assert.notDeepEqual(
        { x: afterCenter.x, y: afterCenter.y },
        { x: beforeCenter.x, y: beforeCenter.y },
    );
    assert.equal(overlay.getByPersistentId('rect:bound'), rect);
    await dispose(editor);
});

test('snapshot round-trip restores serialized overlays and rejects duplicate ids transactionally', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    const original = addRect(editor, 'rect:persisted', { left: 73, angle: 17 });
    const snapshot = editor.saveState();
    editor.getCanvas().remove(original);
    assert.equal(overlay.getByPersistentId('rect:persisted'), null);
    await editor.loadFromState(snapshot);
    const restored = overlay.getByPersistentId('rect:persisted');
    assert.ok(restored);
    assert.notEqual(restored, original);
    assert.equal(restored.left, 73);
    assert.equal(restored.angle, 17);

    const malformed = JSON.parse(snapshot);
    malformed.plugins['foundation:overlay'].data.overlays.push({
        ...malformed.plugins['foundation:overlay'].data.overlays[0],
    });
    await assert.rejects(editor.loadFromState(malformed), /Overlay Foundation state is malformed/);
    const afterRejectedLoad = overlay.getByPersistentId('rect:persisted');
    assert.ok(afterRejectedLoad);
    assert.equal(afterRejectedLoad.left, restored.left);
    assert.equal(afterRejectedLoad.angle, restored.angle);
    await dispose(editor);
});

test('snapshot restore prepares every Overlay before replacing live objects', async () => {
    const { editor, ids, overlay } = createEditor();
    let restoreCount = 0;
    let firstTargetVisibleAtFailure = false;
    let rejectSecondRestore = false;
    registerRectKind(overlay, {
        deserialize: (value, context) => {
            restoreCount += 1;
            if (rejectSecondRestore && restoreCount === 2) {
                firstTargetVisibleAtFailure = overlay.getByPersistentId('rect:target-one') !== null;
                throw new Error('synthetic Overlay restore failure');
            }
            return new context.fabric.Rect(value);
        },
    });
    await initializeAndLoad(editor, ids);
    const first = addRect(editor, 'rect:target-one');
    const second = addRect(editor, 'rect:target-two');
    const target = editor.saveState();
    editor.getCanvas().remove(first, second);
    const current = addRect(editor, 'rect:current');
    rejectSecondRestore = true;

    await assert.rejects(editor.loadFromState(target), /synthetic Overlay restore failure/);

    assert.equal(firstTargetVisibleAtFailure, false);
    const restoredCurrent = overlay.getByPersistentId('rect:current');
    assert.ok(restoredCurrent);
    assert.equal(restoredCurrent.left, current.left);
    await dispose(editor);
});

test('Snapshot rejects an unregistered object marked as a persistent Overlay', async () => {
    const { editor, ids } = createEditor();
    await initializeAndLoad(editor, ids);
    const unsafe = new fabric.Rect({ left: 12, top: 16, width: 20, height: 18 });
    unsafe.editorOverlayKind = 'example-test:unregistered-persistent-kind';
    unsafe.editorOverlayId = 'unsafe:one';
    editor.getCanvas().add(unsafe);

    assert.throws(() => editor.saveState(), /Persistent overlay kind .* is not registered/);

    await dispose(editor);
});

test('snapshot round-trip restores the persistent overlay selection', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    addRect(editor, 'rect:selected', { left: 73 });
    overlay.select(['rect:selected']);
    const snapshot = editor.saveState();
    overlay.discardSelection();

    await editor.loadFromState(snapshot);

    assert.deepEqual(overlay.getSelection().ids, ['rect:selected']);
    await dispose(editor);
});

test('export contributors render from a copy and never mutate the live overlay', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    const rect = addRect(editor, 'rect:export', { left: 42, top: 31, angle: 11 });
    let renderCount = 0;
    const renderer = overlay.registerExportRenderer({
        id: `${TEST_KIND}-renderer`,
        kind: TEST_KIND,
        ownerPluginId: TEST_OWNER,
        order: 10,
        async render(context) {
            renderCount += 1;
            context.targetCanvas.add(await context.source.clone());
        },
    });
    const before = {
        left: rect.left,
        top: rect.top,
        angle: rect.angle,
        canvas: rect.canvas,
        objectCount: editor.getCanvas().getObjects().length,
    };
    const dataUrl = await editor.exportImageBase64({ area: 'canvas', format: 'png' });
    assert.match(dataUrl, /^data:image\/png;base64,/);
    assert.equal(renderCount, 1);
    assert.deepEqual(
        {
            left: rect.left,
            top: rect.top,
            angle: rect.angle,
            canvas: rect.canvas,
            objectCount: editor.getCanvas().getObjects().length,
        },
        before,
    );
    renderer.dispose();
    await dispose(editor);
});

test('kind export defaults remain overridable for each export call', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay, { exportByDefault: false });
    await initializeAndLoad(editor, ids);
    addRect(editor, 'rect:optional-export');
    let renderCount = 0;
    overlay.registerExportRenderer({
        id: `${TEST_KIND}-optional-renderer`,
        kind: TEST_KIND,
        ownerPluginId: TEST_OWNER,
        order: 10,
        render: () => {
            renderCount += 1;
        },
    });

    await editor.exportImageBase64({ area: 'canvas', format: 'png' });
    assert.equal(renderCount, 0);

    await editor.exportImageBase64({
        area: 'canvas',
        format: 'png',
        contributors: {
            'foundation:overlay': { includeKinds: [TEST_KIND] },
        },
    });
    assert.equal(renderCount, 1);
    await dispose(editor);
});

test('flatten replaces the raster once, removes only queried overlays, and keeps index order valid', async () => {
    const { editor, ids, overlay } = createEditor();
    registerRectKind(overlay);
    await initializeAndLoad(editor, ids);
    addRect(editor, 'rect:flatten', { left: 12 });
    const retained = addRect(editor, 'rect:retained', { left: 92 });
    await overlay.flatten({ ids: ['rect:flatten'], includeLocked: true });
    assert.equal(overlay.getByPersistentId('rect:flatten'), null);
    assert.equal(overlay.getByPersistentId('rect:retained'), retained);
    assert.equal(retained.visible, true);
    assert.equal(editor.getCanvas().getObjects()[0].editorObjectKind, 'baseImage');
    assert.equal(editor.isImageLoaded(), true);
    await dispose(editor);
});

test('flatten decode uses the transaction signal and transfers successful replacement ownership', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor();
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    const request = await controlled.waitForRequest();
    assert.equal(request.options.crossOrigin, 'anonymous');
    assert.ok(request.options.signal instanceof AbortSignal);
    const replacement = await fabric.FabricImage.fromURL(request.source, {
        crossOrigin: 'anonymous',
    });
    const disposal = trackImageDisposal(replacement);
    request.gate.resolve(replacement);

    await flattening;

    assert.equal(editor.getCanvas().getObjects()[0], replacement);
    assert.equal(disposal.count, 0);
    assert.equal(overlay.getByPersistentId('rect:controlled-flatten'), null);
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    await dispose(editor);
});

test('parent abort settles flatten promptly and disposes a late decoded image', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor();
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    void flattening.catch(() => undefined);
    const request = await controlled.waitForRequest();
    const reason = new DOMException('Synthetic parent cancellation.', 'AbortError');
    const aborting = editor.geometry.abortActive(reason);

    await assert.rejects(flattening, (error) => {
        assert.equal(causeChainIncludes(error, reason), true);
        return true;
    });
    await aborting;

    assert.equal(request.options.signal.aborted, true);
    assert.ok(overlay.getByPersistentId('rect:controlled-flatten'));
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    const lateImage = await fabric.FabricImage.fromURL(request.source, {
        crossOrigin: 'anonymous',
    });
    const lateDisposal = trackImageDisposal(lateImage);
    request.gate.resolve(lateImage);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(lateDisposal.count, 1);
    await dispose(editor);
});

test('flatten decode timeout rejects promptly, preserves overlays, and cleans up late results', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor({
        imageLoadTimeoutMs: 20,
    });
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    void flattening.catch(() => undefined);
    const request = await controlled.waitForRequest();
    const deadline = new Promise((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error('Flatten timeout did not settle promptly.')),
            1_000,
        );
        flattening.then(
            () => {
                clearTimeout(timeout);
                resolve();
            },
            (error) => {
                clearTimeout(timeout);
                resolve(error);
            },
        );
    });
    const failure = await deadline;

    assert.ok(failure instanceof Error);
    assert.equal(
        causeChainMatches(
            failure,
            (error) =>
                error?.code === 'OVERLAY_FLATTEN_ERROR' && /decode timed out/i.test(error.message),
        ),
        true,
    );
    assert.equal(request.options.signal.aborted, true);
    assert.ok(overlay.getByPersistentId('rect:controlled-flatten'));
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    const lateImage = await fabric.FabricImage.fromURL(request.source, {
        crossOrigin: 'anonymous',
    });
    const lateDisposal = trackImageDisposal(lateImage);
    request.gate.resolve(lateImage);
    await new Promise((resolve) => setImmediate(resolve));
    assert.equal(lateDisposal.count, 1);
    await dispose(editor);
});

test('flatten wraps decoder rejection with its cause and preserves selected overlays', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor();
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    const request = await controlled.waitForRequest();
    const decodeFailure = new Error('Synthetic flatten decode failure.');
    request.gate.reject(decodeFailure);

    await assert.rejects(flattening, (error) => {
        assert.equal(causeChainIncludes(error, decodeFailure), true);
        assert.equal(
            causeChainMatches(error, (cause) => cause?.code === 'OVERLAY_FLATTEN_ERROR'),
            true,
        );
        return true;
    });

    assert.ok(overlay.getByPersistentId('rect:controlled-flatten'));
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    await dispose(editor);
});

test('flatten disposes a replacement rejected before Core ownership transfer', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor();
    const canvas = editor.getCanvas();
    const previousBaseImage = canvas.getObjects()[0];
    const originalRemove = canvas.remove.bind(canvas);
    const rasterFailure = new Error('Synthetic replacement transaction failure.');
    canvas.remove = (...objects) => {
        if (objects.includes(previousBaseImage)) {
            canvas.remove = originalRemove;
            throw rasterFailure;
        }
        return originalRemove(...objects);
    };
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    const request = await controlled.waitForRequest();
    const replacement = await fabric.FabricImage.fromURL(request.source, {
        crossOrigin: 'anonymous',
    });
    const disposal = trackImageDisposal(replacement);
    request.gate.resolve(replacement);

    await assert.rejects(flattening, (error) => {
        assert.equal(causeChainIncludes(error, rasterFailure), true);
        return true;
    });

    assert.equal(disposal.count, 1);
    assert.ok(overlay.getByPersistentId('rect:controlled-flatten'));
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    canvas.remove = originalRemove;
    await dispose(editor);
});

test('post-transfer flatten failure leaves replacement cleanup to transaction rollback', async () => {
    const { controlled, editor, overlay } = await createControlledFlattenEditor();
    const canvas = editor.getCanvas();
    const selected = overlay.getByPersistentId('rect:controlled-flatten');
    const originalRemove = canvas.remove.bind(canvas);
    const removalFailure = new Error('Synthetic selected overlay removal failure.');
    canvas.remove = (...objects) => {
        if (objects.includes(selected)) {
            canvas.remove = originalRemove;
            throw removalFailure;
        }
        return originalRemove(...objects);
    };
    const flattening = overlay.flatten({
        ids: ['rect:controlled-flatten'],
        includeLocked: true,
    });
    const request = await controlled.waitForRequest();
    const replacement = await fabric.FabricImage.fromURL(request.source, {
        crossOrigin: 'anonymous',
    });
    const disposal = trackImageDisposal(replacement);
    request.gate.resolve(replacement);

    await assert.rejects(flattening, (error) => {
        assert.equal(causeChainIncludes(error, removalFailure), true);
        return true;
    });

    assert.notEqual(editor.getCanvas().getObjects()[0], replacement);
    assert.equal(disposal.count, 1);
    assert.ok(overlay.getByPersistentId('rect:controlled-flatten'));
    assert.ok(overlay.getByPersistentId('rect:controlled-retained'));
    assert.equal(controlled.staticCanvasDisposals, 1);
    canvas.remove = originalRemove;
    await dispose(editor);
    assert.equal(disposal.count, 1);
});

test('flatten rejects an oversized temporary Canvas before allocation or encoding', async () => {
    const ids = resetEditorDom({ containerWidth: 96, containerHeight: 72 });
    let staticCanvasConstructions = 0;
    let encodes = 0;
    class TrackingStaticCanvas extends fabric.StaticCanvas {
        constructor(...args) {
            staticCanvasConstructions += 1;
            super(...args);
        }

        toDataURL(...args) {
            encodes += 1;
            return super.toDataURL(...args);
        }
    }
    const editor = new ImageEditorCore(
        { ...fabric, StaticCanvas: TrackingStaticCanvas },
        {
            canvasWidth: 96,
            canvasHeight: 72,
            maxExportDimension: 128,
            maxExportPixels: 16_384,
        },
    );
    const overlay = editor.use(overlayFoundationPlugin());
    registerRectKind(overlay);
    await editor.init({ canvas: ids.canvas, canvasContainer: ids.canvasContainer });
    await editor.loadImage(makeImageDataUrl({ width: 80, height: 60 }));
    addRect(editor, 'rect:oversized-flatten');
    editor.getCanvas().setDimensions({ width: 256, height: 72 });

    await assert.rejects(
        overlay.flatten({ ids: ['rect:oversized-flatten'], includeLocked: true }),
        /budget/i,
    );
    assert.equal(staticCanvasConstructions, 0);
    assert.equal(encodes, 0);
    assert.ok(overlay.getByPersistentId('rect:oversized-flatten'));
    await dispose(editor);
});

test('typed PluginRef retrieves the same Overlay Foundation API instance', async () => {
    const { editor, ids, overlay } = createEditor();
    assert.equal(editor.getPlugin(overlayFoundationRef), overlay);
    await editor.init({ canvas: ids.canvas });
    await dispose(editor);
});
