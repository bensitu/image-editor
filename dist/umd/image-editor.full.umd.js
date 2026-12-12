(function(global, factory) {
  typeof exports === 'object' && typeof module !== 'undefined' ?  factory(exports) :
  typeof define === 'function' && define.amd ? define(['exports'], factory) :
  (global = typeof globalThis !== 'undefined' ? globalThis : global || self, factory((global.ImageEditorFull = {})));
})(this, function(exports) {
Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
// dist/esm/utils/base64-payload.js
	const STANDARD_BASE64_BODY_PATTERN = /^[A-Za-z0-9+/]*$/u;
	function base64PayloadByteLength(payload) {
		const firstPaddingIndex = payload.indexOf("=");
		const body = firstPaddingIndex === -1 ? payload : payload.slice(0, firstPaddingIndex);
		const padding = firstPaddingIndex === -1 ? "" : payload.slice(firstPaddingIndex);
		if (!STANDARD_BASE64_BODY_PATTERN.test(body) || padding !== "" && !/^={1,2}$/u.test(padding)) throw new TypeError("Base64 payload contains non-standard characters or padding.");
		const remainder = payload.length % 4;
		if (remainder === 1 || padding.length > 0 && remainder !== 0) throw new RangeError("Base64 payload length is malformed.");
		return Math.floor(payload.length * 3 / 4) - padding.length;
	}

// dist/esm/utils/raster-output.js
	function inspectRasterOutput(dataUrl, expectedMimeType) {
		const match = /^data:(image\/(?:png|jpeg|webp));base64,/u.exec(dataUrl);
		if (!match) throw new TypeError("Raster encoding did not produce a supported image Data URL.");
		const mimeType = match[1];
		if (expectedMimeType && mimeType !== expectedMimeType) throw new TypeError(`Raster encoder returned ${mimeType} instead of ${expectedMimeType}.`);
		const bytes = base64PayloadByteLength(dataUrl.slice(match[0].length));
		if (bytes === 0) throw new TypeError("Raster encoding produced an empty image.");
		return Object.freeze({
			mimeType,
			bytes
		});
	}
	function rasterBackground(format, background) {
		return format === "jpeg" && (!background || background.trim().toLowerCase() === "transparent") ? "#ffffff" : background;
	}

// dist/esm/plugin-kernel/errors.js
	function createPluginErrorOptions(pluginId, cause) {
		return {
			...pluginId ? { pluginId } : {},
			...cause === void 0 ? {} : { cause }
		};
	}
	function derivePluginErrorName(code) {
		return `${code.replace("PLUGIN_DEPENDENCY_MISSING", "PLUGIN_DEPENDENCY").replace("PLUGIN_BATCH_INSTALL_FAILED", "PLUGIN_BATCH_INSTALL").replace("PLUGIN_PERMISSION_REQUIRED", "PLUGIN_PERMISSION").replace(/_ERROR$/u, "").toLowerCase().replace(/(?:^|_)[a-z]/gu, (match) => match.slice(-1).toUpperCase())}Error`;
	}
	var PluginError = class PluginError extends Error {
		constructor(code, message, options = {}) {
			super(message);
			this.name = new.target === PluginError ? "PluginError" : derivePluginErrorName(code);
			this.code = code;
			this.pluginId = options.pluginId;
			this.cause = options.cause;
		}
	};
	var PluginManifestError = class extends PluginError {
		constructor(message, options = {}) {
			super("PLUGIN_MANIFEST_ERROR", `[ImageEditor] ${message}`, options);
		}
	};
	var PluginIdentityConflictError = class extends PluginManifestError {
		constructor(referenceId, manifestId) {
			super(`Plugin reference "${referenceId}" does not match manifest identity "${manifestId}".`, { pluginId: referenceId });
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "PluginIdentityConflictError"
			});
			this.referenceId = referenceId;
			this.manifestId = manifestId;
		}
	};
	var PluginEngineVersionError = class extends PluginManifestError {
		constructor(pluginId, engineRange, coreApiVersion) {
			super(`Plugin "${pluginId}" requires engine range "${engineRange}", which does not include Core API "${coreApiVersion}".`, { pluginId });
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "PluginEngineVersionError"
			});
			this.engineRange = engineRange;
			this.coreApiVersion = coreApiVersion;
		}
	};
	var PluginApiVersionError = class extends PluginManifestError {
		constructor(pluginId, referenceApiVersion, manifestApiVersion) {
			super(`Plugin "${pluginId}" reference API version "${referenceApiVersion}" does not match manifest API version "${manifestApiVersion}".`, { pluginId });
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "PluginApiVersionError"
			});
			this.referenceApiVersion = referenceApiVersion;
			this.manifestApiVersion = manifestApiVersion;
		}
	};
	var PluginAggregateError = class extends PluginError {
		constructor(message, errors, options = {}) {
			var _a;
			super("PLUGIN_AGGREGATE_ERROR", message, {
				...options,
				cause: (_a = options.cause) !== null && _a !== void 0 ? _a : errors[0]
			});
			this.errors = Object.freeze([...errors]);
		}
	};
	var PluginAlreadyInstalledError = class extends PluginError {
		constructor(pluginId) {
			super("PLUGIN_ALREADY_INSTALLED", `[ImageEditor] Plugin "${pluginId}" is already installed. Direct duplicate installation is not allowed.`, { pluginId });
		}
	};
	var PluginDefinitionAlreadyBoundError = class extends PluginError {
		constructor(pluginId, boundHostState) {
			super("PLUGIN_DEFINITION_ALREADY_BOUND", `[ImageEditor] Plugin Definition "${pluginId}" is already bound to another Host in state "${boundHostState}". Dispose that Host before reusing the same Definition object.`, { pluginId });
			this.boundHostState = boundHostState;
		}
	};
	var PluginNotInstalledError = class extends PluginError {
		constructor(pluginId) {
			super("PLUGIN_NOT_INSTALLED", `[ImageEditor] Plugin "${pluginId}" is not installed.`, { pluginId });
		}
	};
	var PluginDependencyError = class extends PluginError {
		constructor(details) {
			const packageHint = details.packageHint ? ` Package hint: ${details.packageHint}.` : "";
			const available = details.availablePluginIds.length > 0 ? details.availablePluginIds.join(", ") : "none";
			super("PLUGIN_DEPENDENCY_MISSING", `[ImageEditor] Plugin "${details.consumerPluginId}" requires Plugin "${details.dependencyId}" API "${details.requiredApiVersion}", but it is not available. Available Plugins: ${available}.${packageHint} ${details.planHint}`, { pluginId: details.consumerPluginId });
			this.consumerPluginId = details.consumerPluginId;
			this.dependencyId = details.dependencyId;
			this.requiredApiVersion = details.requiredApiVersion;
			this.availablePluginIds = Object.freeze([...details.availablePluginIds]);
			this.packageHint = details.packageHint;
			this.planHint = details.planHint;
		}
	};
	var PluginDependencyCycleError = class extends PluginError {
		constructor(cycle) {
			super("PLUGIN_DEPENDENCY_CYCLE", `[ImageEditor] Plugin dependency cycle detected: ${cycle.join(" -> ")}.`, createPluginErrorOptions(cycle[0]));
			this.cycle = Object.freeze([...cycle]);
		}
	};
	var PluginDefinitionConflictError = class extends PluginError {
		constructor(pluginId) {
			super("PLUGIN_DEFINITION_CONFLICT", `[ImageEditor] Plugin "${pluginId}" has conflicting immutable installation definitions.`, { pluginId });
		}
	};
	var PluginBatchInstallError = class extends PluginError {
		constructor(cause, cleanupErrors = []) {
			super("PLUGIN_BATCH_INSTALL_FAILED", "[ImageEditor] Plugin batch installation failed and was rolled back.", { cause });
			this.cleanupErrors = Object.freeze([...cleanupErrors]);
		}
	};
	var PluginPermissionError = class extends PluginError {
		constructor(pluginId, permission, capabilityId, operation = "access a privileged Capability") {
			super("PLUGIN_PERMISSION_REQUIRED", `[ImageEditor] Plugin "${pluginId}" must declare permission "${permission}" to ${operation} "${capabilityId}".`, { pluginId });
			this.permission = permission;
			this.capabilityId = capabilityId;
			this.operation = operation;
		}
	};
	var CapabilityMissingError = class extends PluginError {
		constructor(details) {
			const available = details.availableProviders.length > 0 ? details.availableProviders.join(", ") : "none";
			super("CAPABILITY_MISSING", `[ImageEditor] Plugin "${details.consumerPluginId}" requires Capability "${details.capabilityId}" range "${details.requestedRange}", but no provider is available. Available providers: ${available}. Include a declared provider in the Plugin Plan.`, { pluginId: details.consumerPluginId });
			this.consumerPluginId = details.consumerPluginId;
			this.capabilityId = details.capabilityId;
			this.requestedRange = details.requestedRange;
			this.availableProviders = Object.freeze([...details.availableProviders]);
		}
	};
	var CapabilityVersionError = class extends PluginError {
		constructor(details, code = "CAPABILITY_VERSION_ERROR", message) {
			var _a, _b;
			const provider = details.providerPluginId ? ` from provider "${details.providerPluginId}"` : "";
			const consumer = details.consumerPluginId ? ` for Plugin "${details.consumerPluginId}"` : "";
			super(code, message !== null && message !== void 0 ? message : `[ImageEditor] Capability "${details.capabilityId}" version "${(_a = details.actualVersion) !== null && _a !== void 0 ? _a : "unavailable"}"${provider} does not satisfy "${details.expectedRange}"${consumer}.`, createPluginErrorOptions((_b = details.consumerPluginId) !== null && _b !== void 0 ? _b : details.providerPluginId, details.cause));
			this.capabilityId = details.capabilityId;
			this.expectedRange = details.expectedRange;
			this.actualVersion = details.actualVersion;
			this.providerPluginId = details.providerPluginId;
			this.consumerPluginId = details.consumerPluginId;
		}
	};
	var PluginCapabilityError = class extends PluginError {
		constructor(details) {
			var _a, _b;
			const installed = (_a = details.installedVersion) !== null && _a !== void 0 ? _a : "not installed";
			const provider = (_b = details.providerPluginId) !== null && _b !== void 0 ? _b : "none";
			super("PLUGIN_CAPABILITY_ERROR", `[ImageEditor] Plugin "${details.consumerPluginId}" requires capability "${details.capabilityId}" range "${details.requestedRange}", but installed version is "${installed}" from provider "${provider}" (${details.reason}).`, {
				pluginId: details.consumerPluginId,
				cause: details.cause
			});
			this.consumerPluginId = details.consumerPluginId;
			this.capabilityId = details.capabilityId;
			this.requestedRange = details.requestedRange;
			this.installedVersion = details.installedVersion;
			this.providerPluginId = details.providerPluginId;
			this.reason = details.reason;
		}
	};
	var CapabilityConflictError = class extends PluginError {
		constructor(capabilityId, installedProviderPluginId, conflictingProviderPluginId) {
			super("CAPABILITY_CONFLICT", installedProviderPluginId === conflictingProviderPluginId ? `[ImageEditor] Plugin "${conflictingProviderPluginId}" cannot register conflicting implementations of Capability "${capabilityId}".` : `[ImageEditor] Capability "${capabilityId}" is already provided by "${installedProviderPluginId}" and cannot also be provided by "${conflictingProviderPluginId}".`, { pluginId: conflictingProviderPluginId });
			this.capabilityId = capabilityId;
			this.installedProviderPluginId = installedProviderPluginId;
			this.conflictingProviderPluginId = conflictingProviderPluginId;
		}
	};
	var PluginLifecycleError = class extends PluginError {
		constructor(pluginId, phase, cause, cleanupErrors = []) {
			super("PLUGIN_LIFECYCLE_ERROR", `[ImageEditor] Plugin "${pluginId}" failed during lifecycle phase "${phase}".`, {
				pluginId,
				cause
			});
			this.phase = phase;
			this.cleanupErrors = Object.freeze([...cleanupErrors]);
		}
	};
	var PluginSetupError = class extends PluginError {
		constructor(pluginId, cause, cleanupErrors = []) {
			super("PLUGIN_SETUP_ERROR", `[ImageEditor] Plugin "${pluginId}" setup failed and its installation was rolled back.`, {
				pluginId,
				cause
			});
			this.cleanupErrors = Object.freeze([...cleanupErrors]);
		}
	};
	var InvalidPluginDefinitionError = class extends PluginManifestError {
		constructor(message, pluginId, cause) {
			super(message, createPluginErrorOptions(pluginId, cause));
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "InvalidPluginDefinitionError"
			});
		}
	};
	var InvalidCapabilityVersionError = class extends CapabilityVersionError {
		constructor(capabilityId, value, valueKind) {
			super({
				capabilityId,
				expectedRange: `valid SemVer ${valueKind}`,
				actualVersion: value
			}, "INVALID_CAPABILITY_VERSION", `[ImageEditor] Capability "${capabilityId}" has invalid SemVer ${valueKind} "${value}".`);
			this.value = value;
			this.valueKind = valueKind;
		}
	};
	var OperationRegistrationError = class extends PluginError {
		constructor(message, pluginId) {
			super("OPERATION_REGISTRATION_ERROR", `[ImageEditor] ${message}`, createPluginErrorOptions(pluginId));
		}
	};
	var OperationConflictError = class extends PluginError {
		constructor(message, pluginId) {
			super("OPERATION_CONFLICT", `[ImageEditor] ${message}`, createPluginErrorOptions(pluginId));
		}
	};
	var ToolRegistrationError = class extends PluginError {
		constructor(message, pluginId) {
			super("TOOL_REGISTRATION_ERROR", `[ImageEditor] ${message}`, createPluginErrorOptions(pluginId));
		}
	};
	var ToolTransitionError = class extends PluginError {
		constructor(toolId, message, pluginId, cause) {
			super("TOOL_TRANSITION_ERROR", `[ImageEditor] Tool "${toolId}" ${message}.`, createPluginErrorOptions(pluginId, cause));
			this.toolId = toolId;
		}
	};
	var PluginKernelDisposedError = class extends PluginError {
		constructor(operation) {
			super("PLUGIN_KERNEL_DISPOSED", `[ImageEditor] Cannot ${operation} after the Plugin Kernel has been disposed.`);
		}
	};
	var PluginKernelStateError = class extends PluginError {
		constructor(operation, state) {
			super("PLUGIN_KERNEL_STATE_ERROR", `[ImageEditor] Cannot ${operation} while the Plugin Kernel is in state "${state}".`);
		}
	};

// dist/esm/plugin-kernel/plugin-identifier.js
	const RUNTIME_IDENTIFIER_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*$/u;
	function isDangerousStateKey(key) {
		return key === "__proto__" || key === "constructor" || key === "prototype";
	}
	function isRuntimeIdentifier(value) {
		return typeof value === "string" && value.length < 129 && RUNTIME_IDENTIFIER_PATTERN.test(value) && !value.split(":").some(isDangerousStateKey);
	}
	function assertPluginIdentifier(pluginId, fieldName = "Plugin id") {
		if (!isRuntimeIdentifier(pluginId)) throw new InvalidPluginDefinitionError(`${fieldName} must use namespace:kebab-case and be at most 128 characters.`, typeof pluginId === "string" ? pluginId : void 0);
		return pluginId;
	}

// dist/esm/plugin-kernel/semver.js
	const numericIdentifier = "(?:0|[1-9]\\d*)";
	const prereleaseIdentifier = `(?:${numericIdentifier}|\\d*[A-Za-z-][0-9A-Za-z-]*)`;
	const semVerPattern = new RegExp(`^(${numericIdentifier})\\.(${numericIdentifier})\\.(${numericIdentifier})(?:-(${prereleaseIdentifier}(?:\\.${prereleaseIdentifier})*))?(?:\\+[0-9A-Za-z-]+(?:\\.[0-9A-Za-z-]+)*)?$`, "u");
	const partialVersionPattern = new RegExp(`^(${numericIdentifier})(?:\\.(${numericIdentifier}|[xX*]))?(?:\\.(${numericIdentifier}|[xX*]))?$`, "u");
	const comparatorPattern = /^(<=|>=|<|>|=|~|\^)?(.+)$/u;
	const MAX_SEMVER_INPUT_LENGTH = 256;
	function parseRangeVersion(value) {
		const exact = semVerPattern.exec(value);
		if (exact) return {
			major: exact[1],
			minor: exact[2],
			patch: exact[3],
			exact: value
		};
		const partial = partialVersionPattern.exec(value);
		if (!partial) return null;
		const minor = partial[2];
		const patch = partial[3];
		if (minor && /[xX*]/u.test(minor) && patch && !/[xX*]/u.test(patch)) return null;
		return {
			major: partial[1],
			minor: minor === void 0 || /[xX*]/u.test(minor) ? null : minor,
			patch: minor === void 0 || /[xX*]/u.test(minor) || patch === void 0 || /[xX*]/u.test(patch) ? null : patch,
			exact: null
		};
	}
	function incrementNumeric(value) {
		const digits = value.split("");
		for (let index = digits.length - 1; index >= 0; index -= 1) {
			if (digits[index] !== "9") {
				digits[index] = String(Number(digits[index]) + 1);
				return digits.join("");
			}
			digits[index] = "0";
		}
		return `1${digits.join("")}`;
	}
	function lowerBound(version) {
		var _a, _b;
		return `${version.major}.${(_a = version.minor) !== null && _a !== void 0 ? _a : 0}.${(_b = version.patch) !== null && _b !== void 0 ? _b : 0}`;
	}
	function exclusiveUpperBound(version) {
		return version.minor === null ? `${incrementNumeric(version.major)}.0.0` : `${version.major}.${incrementNumeric(version.minor)}.0`;
	}
	function caretUpperBound(version) {
		if (version.major !== "0" || version.minor === null) return `${incrementNumeric(version.major)}.0.0`;
		if (version.minor !== "0" || version.patch === null) return `0.${incrementNumeric(version.minor)}.0`;
		return `0.0.${incrementNumeric(version.patch)}`;
	}
	function normalizeComparator(token) {
		var _a, _b;
		if (/^[xX*]$/u.test(token)) return [">=0.0.0"];
		const match = comparatorPattern.exec(token);
		if (!match) return null;
		const operator = (_a = match[1]) !== null && _a !== void 0 ? _a : "";
		if (/^[xX*]$/u.test(match[2])) return ["<", ">"].includes(operator) ? ["<0.0.0-0"] : [">=0.0.0"];
		const version = parseRangeVersion(match[2]);
		if (!version) return null;
		const lower = (_b = version.exact) !== null && _b !== void 0 ? _b : lowerBound(version);
		if (operator === "^") return [`>=${lower}`, `<${caretUpperBound(version)}-0`];
		if (operator === "~") return [`>=${lower}`, `<${exclusiveUpperBound(version)}-0`];
		if (version.exact !== null) return [`${operator}${version.exact}`];
		const upper = exclusiveUpperBound(version);
		if (operator === ">") return [`>=${upper}`];
		if (operator === "<=") return [`<${upper}-0`];
		if (operator === "<") return [`<${lower}-0`];
		if (operator === ">=") return [`>=${lower}`];
		return [`>=${lower}`, `<${upper}-0`];
	}
	function normalizeComparatorSet(value) {
		var _a;
		const hyphen = /^(\S+)\s+-\s+(\S+)$/u.exec(value);
		if (hyphen) {
			const lowerWildcard = /^[xX*]$/u.test(hyphen[1]);
			const upperWildcard = /^[xX*]$/u.test(hyphen[2]);
			const lower = lowerWildcard ? null : parseRangeVersion(hyphen[1]);
			const upper = upperWildcard ? null : parseRangeVersion(hyphen[2]);
			if (!lowerWildcard && !lower || !upperWildcard && !upper) return null;
			const comparators = [lower ? `>=${(_a = lower.exact) !== null && _a !== void 0 ? _a : lowerBound(lower)}` : ">=0.0.0"];
			if (upper) comparators.push(upper.exact === null ? `<${exclusiveUpperBound(upper)}-0` : `<=${upper.exact}`);
			return comparators.join(" ");
		}
		const normalized = [];
		for (const token of value.split(/\s+/u).filter(Boolean)) {
			const comparators = normalizeComparator(token);
			if (!comparators) return null;
			normalized.push(...comparators);
		}
		return normalized.length === 0 ? null : normalized.join(" ");
	}
	function normalizeRange(range) {
		if (range.length === 0 || range.trim() !== range) return null;
		const sets = range.replace(/([><=~^]+)\s+/gu, "$1").split("||").map((entry) => entry.trim());
		if (sets.some((entry) => entry.length === 0)) return null;
		const normalized = sets.map(normalizeComparatorSet);
		return normalized.some((entry) => entry === null) ? null : normalized.join(" || ");
	}
	function compareNumeric(left, right) {
		return left.length === right.length ? left === right ? 0 : left < right ? -1 : 1 : left.length < right.length ? -1 : 1;
	}
	function compareSemVer(left, right) {
		var _a, _b, _c, _d;
		for (let index = 1; index <= 3; index += 1) {
			const comparison = compareNumeric(left[index], right[index]);
			if (comparison !== 0) return comparison;
		}
		const leftPrerelease = (_b = (_a = left[4]) === null || _a === void 0 ? void 0 : _a.split(".")) !== null && _b !== void 0 ? _b : [];
		const rightPrerelease = (_d = (_c = right[4]) === null || _c === void 0 ? void 0 : _c.split(".")) !== null && _d !== void 0 ? _d : [];
		if (leftPrerelease.length === 0 || rightPrerelease.length === 0) return leftPrerelease.length === rightPrerelease.length ? 0 : leftPrerelease.length === 0 ? 1 : -1;
		for (let index = 0; index < Math.max(leftPrerelease.length, rightPrerelease.length); index += 1) {
			const leftIdentifier = leftPrerelease[index];
			const rightIdentifier = rightPrerelease[index];
			if (leftIdentifier === void 0 || rightIdentifier === void 0) return leftIdentifier === rightIdentifier ? 0 : leftIdentifier === void 0 ? -1 : 1;
			if (leftIdentifier === rightIdentifier) continue;
			const leftIsNumeric = /^\d+$/u.test(leftIdentifier);
			const rightIsNumeric = /^\d+$/u.test(rightIdentifier);
			if (leftIsNumeric && rightIsNumeric) return compareNumeric(leftIdentifier, rightIdentifier);
			if (leftIsNumeric !== rightIsNumeric) return leftIsNumeric ? -1 : 1;
			return leftIdentifier < rightIdentifier ? -1 : 1;
		}
		return 0;
	}
	function satisfiesComparator(version, comparator) {
		var _a;
		const match = /^(<=|>=|<|>|=)?(.+)$/u.exec(comparator);
		const target = match && semVerPattern.exec(match[2]);
		if (!match || !target) return false;
		const comparison = compareSemVer(version, target);
		switch ((_a = match[1]) !== null && _a !== void 0 ? _a : "=") {
			case "<": return comparison < 0;
			case "<=": return comparison <= 0;
			case ">": return comparison > 0;
			case ">=": return comparison >= 0;
			default: return comparison === 0;
		}
	}
	function isValidSemVer(version) {
		return version.length <= MAX_SEMVER_INPUT_LENGTH && version.trim() === version && semVerPattern.test(version);
	}
	function isValidSemVerRange(range) {
		return range.length <= MAX_SEMVER_INPUT_LENGTH && normalizeRange(range) !== null;
	}
	function satisfiesSemVer(version, range) {
		if (version.length > MAX_SEMVER_INPUT_LENGTH || range.length > MAX_SEMVER_INPUT_LENGTH || version.trim() !== version) return false;
		const parsedVersion = semVerPattern.exec(version);
		const normalized = normalizeRange(range);
		if (!parsedVersion || !normalized) return false;
		return normalized.split(" || ").some((comparatorSet) => {
			const comparators = comparatorSet.split(" ");
			if (!comparators.every((comparator) => satisfiesComparator(parsedVersion, comparator))) return false;
			if (parsedVersion[4] === void 0) return true;
			return comparators.some((comparator) => {
				const match = comparatorPattern.exec(comparator);
				const target = match && semVerPattern.exec(match[2]);
				return target !== null && target[4] !== void 0 && target[1] === parsedVersion[1] && target[2] === parsedVersion[2] && target[3] === parsedVersion[3];
			});
		});
	}

// dist/esm/plugin-kernel/capability-token.js
	const capabilityTokenBrand = Symbol("ImageEditorCapabilityToken");
	function createCapabilityToken(id, version) {
		if (!isRuntimeIdentifier(id)) throw new InvalidPluginDefinitionError("CapabilityToken id must use namespace:kebab-case and be at most 128 characters.");
		if (!isValidSemVer(version)) throw new InvalidCapabilityVersionError(id, version, "version");
		return Object.freeze({
			id,
			version,
			[capabilityTokenBrand]: true
		});
	}
	function isCapabilityToken(value) {
		if (typeof value !== "object" || value === null) return false;
		return value[capabilityTokenBrand] === true;
	}
	function assertCapabilityRequirement(requirement) {
		var _a;
		const token = requirement === null || requirement === void 0 ? void 0 : requirement.token;
		if (!isCapabilityToken(token)) throw new InvalidCapabilityVersionError("unknown", (_a = requirement === null || requirement === void 0 ? void 0 : requirement.range) !== null && _a !== void 0 ? _a : "", "range");
		if (!isValidSemVerRange(requirement.range)) throw new InvalidCapabilityVersionError(token.id, requirement.range, "range");
	}

// dist/esm/plugin-kernel/reporting.js
	function reportErrorSafely(errorSink, error) {
		if (!errorSink) return;
		try {
			errorSink(error);
		} catch {}
	}
	function reportWarningSafely(warningSink, errorSink, warning) {
		if (!warningSink) return;
		try {
			warningSink(warning);
		} catch (error) {
			reportErrorSafely(errorSink, error);
		}
	}

// dist/esm/plugin-kernel/disposable.js
	function isPromiseLike$1(value) {
		return (typeof value === "object" || typeof value === "function") && value !== null && typeof value.then === "function";
	}
	function observePromise(promise, onRejected) {
		Promise.resolve(promise).catch(onRejected);
	}
	function disposeInReverseSync(disposables, options = {}) {
		var _a;
		const errors = [];
		for (let index = disposables.length - 1; index >= 0; index -= 1) try {
			const result = (_a = disposables[index]) === null || _a === void 0 ? void 0 : _a.dispose();
			if (isPromiseLike$1(result)) {
				const error = /* @__PURE__ */ new Error(`Synchronous cleanup item ${index} returned a Promise. Use the asynchronous disposal path.`);
				errors.push(error);
				Promise.resolve(result).catch((cleanupError) => {
					reportWarningSafely(options.warningSink, options.errorSink, {
						code: "PLUGIN_CLEANUP_FAILED",
						message: `Asynchronous cleanup item ${index} failed after synchronous disposal returned.`,
						...options.pluginId ? { pluginId: options.pluginId } : {},
						cause: cleanupError,
						details: { cleanupIndex: index }
					});
				});
			}
		} catch (error) {
			errors.push(error);
			reportWarningSafely(options.warningSink, options.errorSink, {
				code: "PLUGIN_CLEANUP_FAILED",
				message: `Plugin cleanup item ${index} failed; remaining cleanup continued.`,
				...options.pluginId ? { pluginId: options.pluginId } : {},
				cause: error,
				details: { cleanupIndex: index }
			});
		}
		return Object.freeze(errors);
	}
	function createDisposable(cleanup) {
		let state = "active";
		let pending = null;
		return { dispose() {
			if (state === "disposed") return void 0;
			if (state === "disposing") return pending !== null && pending !== void 0 ? pending : void 0;
			state = "disposing";
			let resolvePending = () => void 0;
			let rejectPending = () => void 0;
			pending = new Promise((resolve, reject) => {
				resolvePending = resolve;
				rejectPending = reject;
			}).finally(() => {
				state = "disposed";
			});
			pending.catch(() => void 0);
			try {
				const result = cleanup();
				if (isPromiseLike$1(result)) {
					Promise.resolve(result).then(resolvePending, rejectPending);
					return pending;
				}
				state = "disposed";
				resolvePending();
				return;
			} catch (error) {
				state = "disposed";
				rejectPending(error);
				throw error;
			}
		} };
	}
	function createNoopDisposable() {
		return createDisposable(() => void 0);
	}
	async function disposeInReverse(disposables, options = {}) {
		var _a;
		const errors = [];
		for (let index = disposables.length - 1; index >= 0; index -= 1) try {
			await ((_a = disposables[index]) === null || _a === void 0 ? void 0 : _a.dispose());
		} catch (error) {
			errors.push(error);
			reportWarningSafely(options.warningSink, options.errorSink, {
				code: "PLUGIN_CLEANUP_FAILED",
				message: `Plugin cleanup item ${index} failed; remaining cleanup continued.`,
				...options.pluginId ? { pluginId: options.pluginId } : {},
				cause: error,
				details: { cleanupIndex: index }
			});
		}
		return errors;
	}

// dist/esm/plugin-kernel/plugin-ref.js
	const pluginRefBrand = Symbol("ImageEditorPluginRef");
	function definePluginRef(id, apiVersion) {
		assertPluginIdentifier(id, "PluginRef id");
		if (apiVersion.length > 64 || !isValidSemVer(apiVersion)) throw new InvalidPluginDefinitionError(`PluginRef "${id}" has invalid API SemVer "${apiVersion}".`, id);
		return Object.freeze({
			id,
			apiVersion,
			[pluginRefBrand]: true
		});
	}
	function isPluginRef(value) {
		if (typeof value !== "object" || value === null) return false;
		return value[pluginRefBrand] === true;
	}

// dist/esm/plugin-kernel/plugin-manifest.js
	const CORE_API_VERSION = "3.0.0";
	const MAX_VERSION_LENGTH = 64;
	const MAX_PLUGIN_DEPENDENCIES = 64;
	const MAX_CAPABILITY_REQUIREMENTS = 64;
	const MAX_PLUGIN_PERMISSIONS = 16;
	const supportedPermissions = /* @__PURE__ */ new Set([
		"fabric:objects",
		"fabric:canvas-read",
		"fabric:custom-class",
		"fabric:global-mutation",
		"core:raster-mutation",
		"core:geometry-participant",
		"core:export-contributor"
	]);
	function isPluginPermission(value) {
		return typeof value === "string" && supportedPermissions.has(value);
	}
	function assertArrayLimit(value, fieldName, maximum) {
		if (value === void 0) return [];
		if (!Array.isArray(value) || value.length > maximum) throw new PluginManifestError(`${fieldName} must be an array containing at most ${maximum} entries.`);
		return value;
	}
	function freezeRequirements(pluginId, value, fieldName) {
		if (value === void 0) return void 0;
		const requirements = assertArrayLimit(value, fieldName, MAX_CAPABILITY_REQUIREMENTS);
		return Object.freeze(requirements.map((requirement) => {
			try {
				assertCapabilityRequirement(requirement);
			} catch (cause) {
				throw new PluginManifestError(`Plugin "${pluginId}" has an invalid capability requirement in ${fieldName}.`, {
					pluginId,
					cause
				});
			}
			return Object.freeze({
				token: requirement.token,
				range: requirement.range
			});
		}));
	}
	function freezePluginDependencies(pluginId, value) {
		if (value === void 0) return void 0;
		const dependencies = assertArrayLimit(value, "Plugin manifest requiresPlugins", MAX_PLUGIN_DEPENDENCIES);
		const dependencyIds = /* @__PURE__ */ new Set();
		const validated = dependencies.map((dependency) => {
			if (!isPluginRef(dependency)) throw new PluginManifestError(`Plugin "${pluginId}" requiresPlugins entries must use definePluginRef().`, { pluginId });
			if (dependency.id === pluginId) throw new PluginManifestError(`Plugin "${pluginId}" cannot depend on itself.`, { pluginId });
			if (dependencyIds.has(dependency.id)) throw new PluginManifestError(`Plugin "${pluginId}" declares dependency "${dependency.id}" more than once.`, { pluginId });
			dependencyIds.add(dependency.id);
			return dependency;
		});
		return Object.freeze(validated);
	}
	function freezePermissions(pluginId, value) {
		if (value === void 0) return void 0;
		const permissions = assertArrayLimit(value, "Plugin manifest permissions", MAX_PLUGIN_PERMISSIONS);
		const permissionSet = /* @__PURE__ */ new Set();
		const validated = permissions.map((permission) => {
			if (typeof permission !== "string" || !isPluginPermission(permission)) throw new PluginManifestError(`Plugin "${pluginId}" declares unsupported permission "${String(permission)}".`, { pluginId });
			const typedPermission = permission;
			if (permissionSet.has(typedPermission)) throw new PluginManifestError(`Plugin "${pluginId}" declares permission "${typedPermission}" more than once.`, { pluginId });
			permissionSet.add(typedPermission);
			return typedPermission;
		});
		return Object.freeze(validated);
	}
	function validatePluginManifest(ref, manifest) {
		if (typeof manifest !== "object" || manifest === null) throw new PluginManifestError(`Plugin "${ref.id}" must define a manifest.`, { pluginId: ref.id });
		const manifestId = assertPluginIdentifier(manifest.id, "Plugin manifest id");
		if (manifestId !== ref.id) throw new PluginIdentityConflictError(ref.id, manifestId);
		if (typeof manifest.version !== "string" || manifest.version.length > MAX_VERSION_LENGTH || !isValidSemVer(manifest.version)) throw new PluginManifestError(`Plugin "${ref.id}" has invalid implementation SemVer "${String(manifest.version)}".`, { pluginId: ref.id });
		if (typeof manifest.apiVersion !== "string" || manifest.apiVersion.length > MAX_VERSION_LENGTH || !isValidSemVer(manifest.apiVersion)) throw new PluginManifestError(`Plugin "${ref.id}" has invalid API SemVer "${String(manifest.apiVersion)}".`, { pluginId: ref.id });
		if (manifest.apiVersion !== ref.apiVersion) throw new PluginApiVersionError(ref.id, ref.apiVersion, manifest.apiVersion);
		if (typeof manifest.engine !== "string" || manifest.engine.length > MAX_VERSION_LENGTH || !isValidSemVerRange(manifest.engine)) throw new InvalidPluginDefinitionError(`Plugin "${ref.id}" has invalid engine SemVer range "${String(manifest.engine)}".`, ref.id);
		if (!satisfiesSemVer("3.0.0", manifest.engine)) throw new PluginEngineVersionError(ref.id, manifest.engine, CORE_API_VERSION);
		const requiresPlugins = freezePluginDependencies(ref.id, manifest.requiresPlugins);
		const requires = freezeRequirements(ref.id, manifest.requires, "Plugin manifest requires");
		const optional = freezeRequirements(ref.id, manifest.optional, "Plugin manifest optional");
		const capabilityIds = /* @__PURE__ */ new Set();
		for (const requirement of [...requires !== null && requires !== void 0 ? requires : [], ...optional !== null && optional !== void 0 ? optional : []]) {
			if (capabilityIds.has(requirement.token.id)) throw new PluginManifestError(`Plugin "${ref.id}" declares capability "${requirement.token.id}" more than once.`, { pluginId: ref.id });
			capabilityIds.add(requirement.token.id);
		}
		const permissions = freezePermissions(ref.id, manifest.permissions);
		return Object.freeze({
			id: manifestId,
			version: manifest.version,
			apiVersion: manifest.apiVersion,
			engine: manifest.engine,
			...requiresPlugins ? { requiresPlugins } : {},
			...requires ? { requires } : {},
			...optional ? { optional } : {},
			...permissions ? { permissions } : {}
		});
	}

// dist/esm/plugin-kernel/capability-registry.js
	function validateProvider(token, implementation, providerPluginId, providerVersion, requiredPermission) {
		var _a, _b;
		if (!isCapabilityToken(token) || !isValidSemVer(token.version)) throw new InvalidCapabilityVersionError((_a = token === null || token === void 0 ? void 0 : token.id) !== null && _a !== void 0 ? _a : "unknown", (_b = token === null || token === void 0 ? void 0 : token.version) !== null && _b !== void 0 ? _b : "", "version");
		if (!isRuntimeIdentifier(providerPluginId)) throw new InvalidPluginDefinitionError(`Invalid Capability provider Runtime ID for "${token.id}".`, providerPluginId);
		if (!isValidSemVer(providerVersion)) throw new InvalidCapabilityVersionError(token.id, providerVersion, "version");
		if (providerVersion !== token.version) throw new CapabilityVersionError({
			capabilityId: token.id,
			expectedRange: token.version,
			actualVersion: providerVersion,
			providerPluginId
		});
		if (requiredPermission !== void 0 && !isPluginPermission(requiredPermission)) throw new InvalidPluginDefinitionError(`Capability "${token.id}" requires an unsupported Plugin permission.`, providerPluginId);
		if (implementation === null || implementation === void 0) throw new PluginCapabilityError({
			consumerPluginId: providerPluginId,
			capabilityId: token.id,
			requestedRange: token.version,
			installedVersion: token.version,
			providerPluginId,
			reason: "incomplete"
		});
	}
	var CapabilityRegistry = class {
		constructor(options = {}) {
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "providers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		provide(token, implementation, providerPluginId, requiredPermission) {
			const registration = this.providePending(token, implementation, providerPluginId, Symbol(`capability:${token.id}`), token.version, requiredPermission);
			registration.commit();
			return registration;
		}
		provideHost(token, implementation, providerPluginId = "core:host", requiredPermission) {
			if (!isCapabilityToken(token)) throw new InvalidPluginDefinitionError("Host capability must use createCapabilityToken().");
			return this.provide(token, implementation, providerPluginId, requiredPermission);
		}
		providePending(token, implementation, providerPluginId, transactionId, providerVersion = token.version, requiredPermission) {
			this.assertActive("provide a capability");
			validateProvider(token, implementation, providerPluginId, providerVersion, requiredPermission);
			const existing = this.providers.get(token.id);
			if (existing) {
				if (existing.providerPluginId === providerPluginId && existing.transactionId === transactionId && existing.version === providerVersion && existing.requiredPermission === requiredPermission && Object.is(existing.implementation, implementation)) {
					const noop = createNoopDisposable();
					return {
						commit: () => void 0,
						dispose: () => noop.dispose()
					};
				}
				throw new CapabilityConflictError(token.id, existing.providerPluginId, providerPluginId);
			}
			const record = {
				token,
				version: providerVersion,
				requiredPermission,
				implementation,
				providerPluginId,
				transactionId,
				complete: false
			};
			this.providers.set(token.id, record);
			const disposable = createDisposable(() => {
				if (this.providers.get(token.id) === record) this.providers.delete(token.id);
			});
			return {
				commit: () => {
					if (this.providers.get(token.id) === record) record.complete = true;
				},
				dispose: () => disposable.dispose()
			};
		}
		require(requirement, consumerPluginId) {
			return this.resolve(requirement, consumerPluginId, false);
		}
		optional(requirement, consumerPluginId) {
			return this.resolve(requirement, consumerPluginId, true);
		}
		requireDefinition(requirement, consumerPluginId, visibleTransactions) {
			return this.resolve(requirement, consumerPluginId, false, visibleTransactions);
		}
		optionalDefinition(requirement, consumerPluginId, visibleTransactions) {
			return this.resolve(requirement, consumerPluginId, true, visibleTransactions);
		}
		getProviderInfo(tokenOrId) {
			this.assertActive("inspect a capability provider");
			const id = typeof tokenOrId === "string" ? tokenOrId : tokenOrId.id;
			if (!isRuntimeIdentifier(id)) throw new InvalidPluginDefinitionError("Invalid Capability Runtime ID.");
			const record = this.providers.get(id);
			if (!(record === null || record === void 0 ? void 0 : record.complete)) return null;
			return Object.freeze({
				capabilityId: record.token.id,
				version: record.version,
				providerPluginId: record.providerPluginId,
				requiredPermission: record.requiredPermission,
				complete: record.complete
			});
		}
		has(tokenOrId) {
			return this.getProviderInfo(tokenOrId) !== null;
		}
		getRequiredPermission(capabilityId, visibleTransactions) {
			this.assertActive("inspect a Capability permission");
			if (!isRuntimeIdentifier(capabilityId)) throw new InvalidPluginDefinitionError("Invalid Capability Runtime ID.");
			const record = this.providers.get(capabilityId);
			if (!record) return void 0;
			if (!record.complete && !(visibleTransactions === null || visibleTransactions === void 0 ? void 0 : visibleTransactions.has(record.transactionId))) return void 0;
			return record.requiredPermission;
		}
		dispose() {
			if (this.disposed) return;
			this.providers.clear();
			this.disposed = true;
		}
		resolve(requirement, consumerPluginId, optional, visibleTransactions) {
			var _a, _b, _c;
			this.assertActive("resolve a capability");
			if (!isRuntimeIdentifier(consumerPluginId)) throw new InvalidPluginDefinitionError("Invalid Capability consumer Runtime ID.", consumerPluginId);
			try {
				assertCapabilityRequirement(requirement);
			} catch (error) {
				throw new PluginCapabilityError({
					consumerPluginId,
					capabilityId: (_b = (_a = requirement === null || requirement === void 0 ? void 0 : requirement.token) === null || _a === void 0 ? void 0 : _a.id) !== null && _b !== void 0 ? _b : "unknown",
					requestedRange: (_c = requirement === null || requirement === void 0 ? void 0 : requirement.range) !== null && _c !== void 0 ? _c : "",
					reason: "invalid-range",
					cause: error
				});
			}
			const record = this.providers.get(requirement.token.id);
			if (!record) {
				if (optional) return null;
				throw new CapabilityMissingError({
					consumerPluginId,
					capabilityId: requirement.token.id,
					requestedRange: requirement.range,
					availableProviders: this.describeProviders()
				});
			}
			if (!record.complete && !(visibleTransactions === null || visibleTransactions === void 0 ? void 0 : visibleTransactions.has(record.transactionId))) {
				if (optional) return null;
				throw new PluginCapabilityError({
					consumerPluginId,
					capabilityId: requirement.token.id,
					requestedRange: requirement.range,
					installedVersion: record.version,
					providerPluginId: record.providerPluginId,
					reason: "incomplete"
				});
			}
			if (!satisfiesSemVer(record.version, requirement.range)) {
				if (!optional) throw new CapabilityVersionError({
					capabilityId: requirement.token.id,
					expectedRange: requirement.range,
					actualVersion: record.version,
					providerPluginId: record.providerPluginId,
					consumerPluginId
				});
				reportWarningSafely(this.options.warningSink, this.options.errorSink, {
					code: "OPTIONAL_CAPABILITY_INCOMPATIBLE",
					message: `Optional integration "${requirement.token.id}" was disabled for plugin "${consumerPluginId}" because installed version "${record.version}" does not satisfy "${requirement.range}".`,
					pluginId: consumerPluginId,
					details: {
						capabilityId: requirement.token.id,
						requestedRange: requirement.range,
						installedVersion: record.version,
						providerPluginId: record.providerPluginId,
						optionalIntegrationDisabled: true
					}
				});
				return null;
			}
			return record.implementation;
		}
		describeProviders() {
			return Object.freeze([...this.providers.values()].filter((record) => record.complete).map((record) => `${record.token.id}@${record.version} (${record.providerPluginId})`).sort());
		}
		assertActive(operation) {
			if (this.disposed) throw new PluginKernelDisposedError(operation);
		}
	};

// dist/esm/plugin-kernel/committed-event-bus.js
	const DEFAULT_COMMITTED_EVENT_LISTENER_TIMEOUT_MS = 5e3;
	const DISPOSED_LISTENER_OUTCOME = Symbol("disposed-listener-outcome");
	const eventBusDisposalStates = /* @__PURE__ */ new WeakMap();
	function getDisposalState(owner) {
		const state = eventBusDisposalStates.get(owner);
		if (!state) throw new Error("Committed event bus disposal state is unavailable.");
		return state;
	}
	var CommittedEventBus = class {
		constructor(options = {}) {
			var _a;
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "emissionTails", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "listenerTimeoutMs", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			const timeout = (_a = options.listenerTimeoutMs) !== null && _a !== void 0 ? _a : DEFAULT_COMMITTED_EVENT_LISTENER_TIMEOUT_MS;
			if (!Number.isSafeInteger(timeout) || timeout <= 0) throw new InvalidPluginDefinitionError("Committed event listener timeout must be a positive safe integer.");
			this.listenerTimeoutMs = timeout;
			eventBusDisposalStates.set(this, {
				controller: new AbortController(),
				activeTimeouts: /* @__PURE__ */ new Set()
			});
		}
		on(eventName, listener) {
			this.assertActive("register a committed event listener");
			this.assertEventName(eventName);
			let eventListeners = this.listeners.get(eventName);
			if (!eventListeners) {
				eventListeners = [];
				this.listeners.set(eventName, eventListeners);
			}
			const erasedListener = listener;
			eventListeners.push(erasedListener);
			return createDisposable(() => {
				const current = this.listeners.get(eventName);
				if (!current) return;
				const index = current.indexOf(erasedListener);
				if (index >= 0) current.splice(index, 1);
				if (current.length === 0) this.listeners.delete(eventName);
			});
		}
		async emitCommitted(eventName, payload) {
			var _a;
			this.assertActive("emit a committed event");
			this.assertEventName(eventName);
			const emission = ((_a = this.emissionTails.get(eventName)) !== null && _a !== void 0 ? _a : Promise.resolve()).then(() => this.dispatch(eventName, payload));
			this.emissionTails.set(eventName, emission);
			try {
				await emission;
			} finally {
				if (this.emissionTails.get(eventName) === emission) this.emissionTails.delete(eventName);
			}
		}
		async dispatch(eventName, payload) {
			var _a;
			if (this.disposed) return;
			const snapshot = [...(_a = this.listeners.get(eventName)) !== null && _a !== void 0 ? _a : []];
			for (let index = 0; index < snapshot.length; index += 1) {
				if (this.disposed) return;
				const listener = snapshot[index];
				if (listener) await this.invokeListener(eventName, index, listener, payload);
			}
		}
		async invokeListener(eventName, listenerIndex, listener, payload) {
			const disposalState = getDisposalState(this);
			const settlement = Promise.resolve().then(() => listener(payload)).then(() => Object.freeze({ status: "fulfilled" }), (error) => Object.freeze({
				status: "rejected",
				error
			}));
			let timeoutHandle;
			const timeout = new Promise((resolve) => {
				timeoutHandle = setTimeout(() => {
					if (timeoutHandle !== void 0) disposalState.activeTimeouts.delete(timeoutHandle);
					resolve(null);
				}, this.listenerTimeoutMs);
				disposalState.activeTimeouts.add(timeoutHandle);
			});
			const disposalSignal = disposalState.controller.signal;
			let removeDisposalListener = () => void 0;
			const disposal = new Promise((resolve) => {
				const abort = () => {
					if (timeoutHandle !== void 0) {
						clearTimeout(timeoutHandle);
						disposalState.activeTimeouts.delete(timeoutHandle);
					}
					resolve(DISPOSED_LISTENER_OUTCOME);
				};
				removeDisposalListener = () => disposalSignal.removeEventListener("abort", abort);
				disposalSignal.addEventListener("abort", abort, { once: true });
				if (disposalSignal.aborted) abort();
			});
			let outcome;
			try {
				outcome = await Promise.race([
					settlement,
					timeout,
					disposal
				]);
			} finally {
				removeDisposalListener();
				if (timeoutHandle !== void 0) {
					clearTimeout(timeoutHandle);
					disposalState.activeTimeouts.delete(timeoutHandle);
				}
			}
			if (outcome === DISPOSED_LISTENER_OUTCOME) return;
			if (outcome === null) {
				reportWarningSafely(this.options.warningSink, this.options.errorSink, {
					code: "COMMITTED_EVENT_LISTENER_TIMEOUT",
					message: `Committed event listener ${listenerIndex} for "${eventName}" exceeded ${this.listenerTimeoutMs} ms; remaining listeners continued.`,
					details: {
						eventName,
						listenerIndex,
						timeoutMs: this.listenerTimeoutMs
					}
				});
				observePromise(settlement.then((lateOutcome) => {
					if (this.disposed || lateOutcome.status !== "rejected") return;
					reportWarningSafely(this.options.warningSink, this.options.errorSink, {
						code: "COMMITTED_EVENT_LISTENER_LATE_FAILURE",
						message: `Timed-out committed event listener ${listenerIndex} for "${eventName}" later rejected.`,
						cause: lateOutcome.error,
						details: {
							eventName,
							listenerIndex,
							timeoutMs: this.listenerTimeoutMs
						}
					});
				}), (error) => {
					if (this.disposed) return;
					reportWarningSafely(this.options.warningSink, this.options.errorSink, {
						code: "COMMITTED_EVENT_LATE_OBSERVER_FAILURE",
						message: `Late listener observation for "${eventName}" failed.`,
						cause: error
					});
				});
				return;
			}
			if (outcome.status === "rejected") reportWarningSafely(this.options.warningSink, this.options.errorSink, {
				code: "COMMITTED_EVENT_LISTENER_FAILED",
				message: `Committed event listener ${listenerIndex} for "${eventName}" failed; remaining listeners continued.`,
				cause: outcome.error,
				details: {
					eventName,
					listenerIndex
				}
			});
		}
		listenerCount(eventName) {
			var _a, _b;
			this.assertActive("inspect committed event listeners");
			if (eventName) {
				this.assertEventName(eventName);
				return (_b = (_a = this.listeners.get(eventName)) === null || _a === void 0 ? void 0 : _a.length) !== null && _b !== void 0 ? _b : 0;
			}
			let count = 0;
			for (const listeners of this.listeners.values()) count += listeners.length;
			return count;
		}
		dispose() {
			if (this.disposed) return;
			this.disposed = true;
			this.listeners.clear();
			this.emissionTails.clear();
			const disposalState = getDisposalState(this);
			for (const timeout of disposalState.activeTimeouts) clearTimeout(timeout);
			disposalState.activeTimeouts.clear();
			disposalState.controller.abort();
		}
		assertActive(operation) {
			if (this.disposed) throw new PluginKernelDisposedError(operation);
		}
		assertEventName(eventName) {
			if (!isRuntimeIdentifier(eventName)) throw new InvalidPluginDefinitionError("Invalid committed event Runtime ID.");
		}
	};

// dist/esm/plugin-kernel/thrown-error.js
	function normalizeThrownError(cause, message) {
		try {
			if (cause instanceof Error) return cause;
		} catch {}
		const error = new Error(message);
		Object.defineProperty(error, "cause", {
			configurable: true,
			value: cause
		});
		return error;
	}

// dist/esm/plugin-kernel/operation-registry.js
	const OPERATION_MODES = [
		"read",
		"busy",
		"animation",
		"mutation"
	];
	const REENTRANCY_POLICIES = [
		"reject",
		"queue",
		"replace",
		"coalesce"
	];
	const CONFLICT_DOMAINS = [
		"document",
		"base-image",
		"geometry",
		"raster",
		"overlay",
		"selection",
		"tool",
		"export",
		"state",
		"image-decode"
	];
	function abortError$3(message) {
		return new DOMException(message, "AbortError");
	}
	function abortReason$1(signal, fallback) {
		var _a;
		return (_a = signal.reason) !== null && _a !== void 0 ? _a : abortError$3(fallback);
	}
	function domainsOverlap(first, second) {
		return first.some((domain) => second.includes(domain));
	}
	function definitionsConflict(first, second) {
		if (first.mode === "read" && second.mode === "read") return false;
		return domainsOverlap(first.conflictDomains, second.conflictDomains);
	}
	var OperationRegistry = class {
		constructor(activitySink) {
			Object.defineProperty(this, "activitySink", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: activitySink
			});
			Object.defineProperty(this, "operations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "activeOperations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "executingRequests", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "idleWaiters", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "pendingRequests", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "suspendedReason", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "lastBusy", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(definition, ownerPluginId) {
			this.assertActive("register an operation");
			this.validateDefinition(definition, ownerPluginId);
			const existing = this.operations.get(definition.id);
			if (existing) throw new OperationRegistrationError(`Operation "${definition.id}" is already registered by "${existing.ownerPluginId}".`, ownerPluginId);
			const record = {
				definition: Object.freeze({
					...definition,
					conflictDomains: Object.freeze([...definition.conflictDomains]),
					allowedDuringTool: definition.allowedDuringTool ? Object.freeze([...definition.allowedDuringTool]) : void 0
				}),
				ownerPluginId
			};
			this.operations.set(definition.id, record);
			return createDisposable(() => {
				if (this.operations.get(definition.id) !== record) return;
				const reason = abortError$3(`Operation "${definition.id}" was unregistered.`);
				for (const active of [...this.activeOperations]) if (active.record === record) this.retireActive(active, reason);
				this.rejectPending((request) => request.record === record, reason);
				this.operations.delete(definition.id);
				this.drainPending();
			});
		}
		begin(operationId, ownerPluginId) {
			this.assertActive("begin an operation");
			if (this.suspendedReason !== null) throw this.suspendedReason;
			const record = this.requireOwned(operationId, ownerPluginId);
			const conflicts = this.findConflicts(record, void 0);
			if (conflicts.length > 0) throw this.conflictError(record, conflicts[0].record, ownerPluginId);
			const active = this.createActive(record, void 0, null);
			this.activeOperations.add(active);
			this.notifyActivityChange();
			return active.token;
		}
		run(operationId, ownerPluginId, args, task, options = {}) {
			var _a;
			this.assertActive("run an operation");
			if (this.suspendedReason !== null) return Promise.reject(this.suspendedReason);
			const record = this.requireOwned(operationId, ownerPluginId);
			this.validateParent(options.parent);
			if ((_a = options.signal) === null || _a === void 0 ? void 0 : _a.aborted) return Promise.reject(abortReason$1(options.signal, `Operation "${operationId}" was aborted.`));
			const existingPending = this.findCoalesciblePending(record, options.parent);
			if (record.definition.reentrancy === "coalesce" && existingPending) {
				const coalesce = record.definition.coalesce;
				if (!coalesce) return Promise.reject(new OperationRegistrationError(`Operation "${operationId}" has no coalesce function.`, ownerPluginId));
				existingPending.args = coalesce(existingPending.args, args);
				return this.addWaiter(existingPending, options.signal);
			}
			const request = {
				record,
				args,
				task,
				options,
				waiters: [],
				active: null,
				state: "pending",
				removeExternalAbortListener: null
			};
			const result = this.addWaiter(request, options.signal);
			this.attachExternalAbort(request);
			this.schedule(request);
			return result;
		}
		beginForHost(operationId) {
			this.assertActive("begin an operation");
			const registered = this.requireRegistered(operationId, "core:host");
			return this.begin(operationId, registered.ownerPluginId);
		}
		runForHost(operationId, args, task, options = {}) {
			const registered = this.requireRegistered(operationId, "core:host");
			return this.run(operationId, registered.ownerPluginId, args, task, options);
		}
		has(operationId) {
			this.assertActive("inspect an operation");
			return this.operations.has(operationId);
		}
		get(operationId) {
			var _a, _b;
			this.assertActive("inspect an operation");
			return (_b = (_a = this.operations.get(operationId)) === null || _a === void 0 ? void 0 : _a.definition) !== null && _b !== void 0 ? _b : null;
		}
		isActive(operationId) {
			this.assertActive("inspect operation state");
			if (!operationId) return this.activeOperations.size > 0;
			return [...this.activeOperations].some((active) => active.record.definition.id === operationId);
		}
		waitForIdle() {
			if (this.isIdle()) return Promise.resolve();
			return new Promise((resolve) => this.idleWaiters.add(resolve));
		}
		hasInFlightOperations() {
			return !this.isIdle();
		}
		async abortAll(reason = abortError$3("All Plugin Kernel operations were aborted.")) {
			this.assertActive("abort operations");
			this.rejectPending(() => true, reason);
			for (const active of [...this.activeOperations]) if (active.request) this.abortActive(active, reason);
			else this.retireActive(active, reason);
			await Promise.allSettled([...this.executingRequests]);
			this.resolveIdleWaiters();
		}
		suspend(reason) {
			this.assertActive("suspend operations");
			const suspendedReason = normalizeThrownError(reason, "[ImageEditor] Plugin Kernel operations were suspended with a non-Error reason.");
			this.suspendedReason = suspendedReason;
			return this.abortAll(suspendedReason);
		}
		dispose() {
			if (this.disposed) return;
			const reason = abortError$3("Operation Registry was disposed.");
			this.rejectPending(() => true, reason);
			for (const active of [...this.activeOperations]) this.retireActive(active, reason);
			this.operations.clear();
			this.suspendedReason = null;
			this.disposed = true;
			this.resolveIdleWaiters();
		}
		schedule(request) {
			var _a, _b;
			if (request.state !== "pending") return;
			const conflicts = this.findConflicts(request.record, request.options.parent);
			const sameOperationActive = conflicts.filter((active) => active.record.definition.id === request.record.definition.id);
			const policy = request.record.definition.reentrancy;
			if (policy === "replace" && sameOperationActive.length > 0) {
				const reason = abortError$3(`Operation "${request.record.definition.id}" was replaced by a newer request.`);
				for (const active of sameOperationActive) this.retireActive(active, reason);
				this.rejectPending((pending) => pending.record === request.record, reason);
			} else if (conflicts.length > 0 && policy === "reject") {
				this.rejectRequest(request, this.conflictError(request.record, conflicts[0].record, request.record.ownerPluginId));
				(_a = request.removeExternalAbortListener) === null || _a === void 0 || _a.call(request);
				request.removeExternalAbortListener = null;
				request.state = "settled";
				this.resolveIdleWaiters();
				return;
			} else if (conflicts.length > 0 && policy === "replace") {
				this.rejectRequest(request, this.conflictError(request.record, conflicts[0].record, request.record.ownerPluginId));
				(_b = request.removeExternalAbortListener) === null || _b === void 0 || _b.call(request);
				request.removeExternalAbortListener = null;
				request.state = "settled";
				this.resolveIdleWaiters();
				return;
			}
			if (this.findConflicts(request.record, request.options.parent).length === 0) this.startRequest(request);
			else {
				this.pendingRequests.push(request);
				this.notifyActivityChange();
			}
		}
		startRequest(request) {
			if (request.state !== "pending") return;
			const active = this.createActive(request.record, request.options.parent, request);
			request.active = active;
			request.state = "active";
			this.activeOperations.add(active);
			this.notifyActivityChange();
			const context = Object.freeze({
				signal: active.controller.signal,
				token: active.token,
				topLevel: active.token.topLevel,
				ownsHistory: active.token.ownsHistory
			});
			let output;
			try {
				output = request.task(request.args, context);
			} catch (error) {
				output = Promise.reject(error);
			}
			const tracked = Promise.resolve(output).then((value) => ({
				status: "fulfilled",
				value
			}), (error) => ({
				status: "rejected",
				error
			})).then((outcome) => {
				this.finishRequest(request);
				if (outcome.status === "rejected") this.rejectRequest(request, outcome.error);
				else if (active.controller.signal.aborted) this.rejectRequest(request, abortReason$1(active.controller.signal, `Operation "${active.token.id}" was aborted.`));
				else this.resolveRequest(request, outcome.value);
			}).finally(() => {
				this.executingRequests.delete(tracked);
				this.resolveIdleWaiters();
			});
			this.executingRequests.add(tracked);
			this.notifyActivityChange();
			tracked.catch(() => void 0);
		}
		finishRequest(request) {
			var _a;
			const active = request.active;
			if (active) {
				this.activeOperations.delete(active);
				active.deactivate();
			}
			(_a = request.removeExternalAbortListener) === null || _a === void 0 || _a.call(request);
			request.removeExternalAbortListener = null;
			request.state = "settled";
			this.drainPending();
			this.resolveIdleWaiters();
		}
		drainPending() {
			if (this.disposed) return;
			for (let index = 0; index < this.pendingRequests.length;) {
				const request = this.pendingRequests[index];
				if (this.findConflicts(request.record, request.options.parent).length > 0) {
					index += 1;
					continue;
				}
				this.pendingRequests.splice(index, 1);
				this.startRequest(request);
			}
		}
		createActive(record, parent, request) {
			var _a;
			const controller = new AbortController();
			let active = true;
			const activeReference = { current: null };
			const entry = {
				record,
				controller,
				token: Object.freeze({
					id: record.definition.id,
					ownerPluginId: record.ownerPluginId,
					parentId: (_a = parent === null || parent === void 0 ? void 0 : parent.id) !== null && _a !== void 0 ? _a : null,
					topLevel: parent === void 0,
					ownsHistory: parent === void 0,
					signal: controller.signal,
					get active() {
						return active;
					},
					dispose: () => {
						const entry = activeReference.current;
						if (!active || !entry) return;
						this.retireActive(entry, abortError$3(`Operation "${record.definition.id}" was cancelled.`));
						this.drainPending();
						this.resolveIdleWaiters();
					}
				}),
				deactivate: () => {
					active = false;
				},
				request
			};
			activeReference.current = entry;
			return entry;
		}
		retireActive(active, reason) {
			if (!active.token.active) return;
			this.activeOperations.delete(active);
			active.deactivate();
			active.controller.abort(reason);
			if (active.request && active.request.state === "active") active.request.state = "retired";
		}
		abortActive(active, reason) {
			if (!active.token.active || active.controller.signal.aborted) return;
			active.controller.abort(reason);
		}
		findConflicts(record, parent) {
			return [...this.activeOperations].filter((active) => {
				if (parent && active.token === parent) return false;
				return definitionsConflict(record.definition, active.record.definition);
			});
		}
		findCoalesciblePending(record, parent) {
			return this.pendingRequests.find((request) => request.record === record && request.options.parent === parent);
		}
		addWaiter(request, signal) {
			return new Promise((resolve, reject) => {
				const waiter = {
					resolve,
					reject,
					removeAbortListener: null,
					settled: false
				};
				request.waiters.push(waiter);
				if (!signal) return;
				const abort = () => {
					var _a, _b;
					if (waiter.settled) return;
					if (request.state === "active" && request.active && request.waiters.length === 1) {
						(_a = waiter.removeAbortListener) === null || _a === void 0 || _a.call(waiter);
						waiter.removeAbortListener = null;
						this.abortActive(request.active, abortReason$1(signal, `Operation "${request.record.definition.id}" was aborted.`));
						return;
					}
					waiter.settled = true;
					(_b = waiter.removeAbortListener) === null || _b === void 0 || _b.call(waiter);
					waiter.removeAbortListener = null;
					const index = request.waiters.indexOf(waiter);
					if (index >= 0) request.waiters.splice(index, 1);
					reject(abortReason$1(signal, `Operation "${request.record.definition.id}" was aborted.`));
					if (request.waiters.length === 0) this.abortRequestWithoutWaiters(request, signal);
				};
				signal.addEventListener("abort", abort, { once: true });
				waiter.removeAbortListener = () => signal.removeEventListener("abort", abort);
				if (signal.aborted) abort();
			});
		}
		abortRequestWithoutWaiters(request, signal) {
			var _a;
			const reason = abortReason$1(signal, `Operation "${request.record.definition.id}" was aborted.`);
			if (request.state === "pending") {
				this.pendingRequests = this.pendingRequests.filter((entry) => entry !== request);
				(_a = request.removeExternalAbortListener) === null || _a === void 0 || _a.call(request);
				request.removeExternalAbortListener = null;
				request.state = "settled";
			} else if (request.active) this.abortActive(request.active, reason);
			this.drainPending();
			this.resolveIdleWaiters();
		}
		attachExternalAbort(request) {
			var _a;
			const signals = [.../* @__PURE__ */ new Set([(_a = request.options.parent) === null || _a === void 0 ? void 0 : _a.signal])].filter((signal) => signal !== void 0);
			if (signals.length === 0) return;
			const abort = () => {
				var _a;
				const signal = signals.find((candidate) => candidate.aborted);
				const reason = signal ? abortReason$1(signal, `Operation "${request.record.definition.id}" was aborted.`) : abortError$3(`Operation "${request.record.definition.id}" was aborted.`);
				if (request.state === "pending") {
					this.pendingRequests = this.pendingRequests.filter((entry) => entry !== request);
					this.rejectRequest(request, reason);
					(_a = request.removeExternalAbortListener) === null || _a === void 0 || _a.call(request);
					request.removeExternalAbortListener = null;
					request.state = "settled";
				} else if (request.active) this.abortActive(request.active, reason);
				this.drainPending();
				this.resolveIdleWaiters();
			};
			for (const signal of signals) signal.addEventListener("abort", abort, { once: true });
			request.removeExternalAbortListener = () => {
				for (const signal of signals) signal.removeEventListener("abort", abort);
			};
			if (signals.some((signal) => signal.aborted)) abort();
		}
		rejectPending(predicate, reason) {
			var _a;
			const retained = [];
			for (const request of this.pendingRequests) {
				if (!predicate(request)) {
					retained.push(request);
					continue;
				}
				this.rejectRequest(request, reason);
				(_a = request.removeExternalAbortListener) === null || _a === void 0 || _a.call(request);
				request.state = "settled";
			}
			this.pendingRequests = retained;
			this.resolveIdleWaiters();
		}
		resolveRequest(request, value) {
			var _a;
			for (const waiter of request.waiters) {
				if (waiter.settled) continue;
				waiter.settled = true;
				(_a = waiter.removeAbortListener) === null || _a === void 0 || _a.call(waiter);
				waiter.removeAbortListener = null;
				waiter.resolve(value);
			}
			request.waiters.length = 0;
		}
		rejectRequest(request, error) {
			var _a;
			for (const waiter of request.waiters) {
				if (waiter.settled) continue;
				waiter.settled = true;
				(_a = waiter.removeAbortListener) === null || _a === void 0 || _a.call(waiter);
				waiter.removeAbortListener = null;
				waiter.reject(error);
			}
			request.waiters.length = 0;
		}
		requireRegistered(operationId, ownerPluginId) {
			this.assertActive("access an operation");
			const registered = this.operations.get(operationId);
			if (!registered) throw new OperationConflictError(`Operation "${operationId}" is not registered.`, ownerPluginId);
			return registered;
		}
		requireOwned(operationId, ownerPluginId) {
			const registered = this.requireRegistered(operationId, ownerPluginId);
			if (registered.ownerPluginId !== ownerPluginId) throw new OperationConflictError(`Operation "${operationId}" belongs to "${registered.ownerPluginId}", not "${ownerPluginId}".`, ownerPluginId);
			return registered;
		}
		validateParent(parent) {
			if (!parent) return;
			if (!parent.active || parent.signal.aborted || ![...this.activeOperations].some((active) => active.token === parent)) throw new OperationConflictError(`Parent operation "${parent.id}" is not active.`, parent.ownerPluginId);
		}
		validateDefinition(definition, ownerPluginId) {
			if (!isRuntimeIdentifier(ownerPluginId)) throw new OperationRegistrationError("Invalid Operation owner Runtime ID.", ownerPluginId);
			if (!isRuntimeIdentifier(definition.id)) throw new OperationRegistrationError("Invalid Operation Runtime ID.", ownerPluginId);
			if (!OPERATION_MODES.includes(definition.mode)) throw new OperationRegistrationError(`Operation "${definition.id}" has invalid mode "${definition.mode}".`, ownerPluginId);
			if (!REENTRANCY_POLICIES.includes(definition.reentrancy)) throw new OperationRegistrationError(`Operation "${definition.id}" has invalid reentrancy policy.`, ownerPluginId);
			if (!Array.isArray(definition.conflictDomains) || definition.conflictDomains.length === 0 || definition.conflictDomains.some((domain) => !CONFLICT_DOMAINS.includes(domain)) || new Set(definition.conflictDomains).size !== definition.conflictDomains.length) throw new OperationRegistrationError(`Operation "${definition.id}" has invalid conflict domains.`, ownerPluginId);
			if (definition.reentrancy === "coalesce" && typeof definition.coalesce !== "function") throw new OperationRegistrationError(`Operation "${definition.id}" must define coalesce().`, ownerPluginId);
			if (definition.allowedDuringTool !== void 0 && (!Array.isArray(definition.allowedDuringTool) || definition.allowedDuringTool.some((toolId) => !isRuntimeIdentifier(toolId)) || new Set(definition.allowedDuringTool).size !== definition.allowedDuringTool.length)) throw new OperationRegistrationError(`Operation "${definition.id}" has invalid allowed Tool ids.`, ownerPluginId);
		}
		conflictError(requested, active, ownerPluginId) {
			return new OperationConflictError(`Operation "${requested.definition.id}" conflicts with active operation "${active.definition.id}" in domain(s) ${requested.definition.conflictDomains.filter((domain) => active.definition.conflictDomains.includes(domain)).join(", ")}.`, ownerPluginId);
		}
		isIdle() {
			return this.activeOperations.size === 0 && this.pendingRequests.length === 0 && this.executingRequests.size === 0;
		}
		resolveIdleWaiters() {
			this.notifyActivityChange();
			if (!this.isIdle()) return;
			for (const resolve of this.idleWaiters) resolve();
			this.idleWaiters.clear();
		}
		notifyActivityChange() {
			var _a;
			const busy = !this.isIdle();
			if (busy === this.lastBusy) return;
			this.lastBusy = busy;
			try {
				(_a = this.activitySink) === null || _a === void 0 || _a.call(this);
			} catch {}
		}
		assertActive(operation) {
			if (this.disposed) throw new PluginKernelDisposedError(operation);
		}
	};

// dist/esm/plugin-kernel/operation-ids.js
	const coreOperationIds = Object.freeze({
		loadImage: "core:load-image",
		commitLoadImage: "core:commit-load-image",
		loadState: "core:load-state",
		export: "core:export",
		relayout: "core:relayout"
	});
	const cropOperationIds = Object.freeze({
		enter: "crop:enter",
		updateRect: "crop:update-rect",
		setAspectRatio: "crop:set-aspect-ratio",
		setRotation: "crop:set-rotation",
		apply: "crop:apply",
		cancel: "crop:cancel"
	});
	const mosaicOperationIds = Object.freeze({
		enter: "mosaic:enter",
		beginStroke: "mosaic:begin-stroke",
		appendStroke: "mosaic:append-stroke",
		endStroke: "mosaic:end-stroke",
		commit: "mosaic:commit",
		cancel: "mosaic:cancel",
		configure: "mosaic:configure"
	});
	const historyOperationIds = Object.freeze({
		undo: "history:undo",
		redo: "history:redo"
	});

// dist/esm/plugin-kernel/plugin-definition-lease.js
	const definitionAliases = /* @__PURE__ */ new WeakMap();
	const definitionLeases = /* @__PURE__ */ new WeakMap();
	function resolvePluginDefinitionIdentity(definition) {
		let current = definition;
		const visited = /* @__PURE__ */ new Set();
		while (definitionAliases.has(current) && !visited.has(current)) {
			visited.add(current);
			current = definitionAliases.get(current);
		}
		return current;
	}
	function aliasPluginDefinitionIdentity(snapshot, source) {
		definitionAliases.set(snapshot, resolvePluginDefinitionIdentity(source));
		return snapshot;
	}
	function markCanonicalPluginDefinition(definition, source = definition) {
		return aliasPluginDefinitionIdentity(definition, source);
	}
	function isCanonicalPluginDefinition(definition) {
		return (typeof definition === "object" || typeof definition === "function") && definition !== null && definitionAliases.has(definition);
	}
	function acquirePluginDefinitionLease(definition, host, pluginId) {
		const identity = resolvePluginDefinitionIdentity(definition);
		const boundHost = definitionLeases.get(identity);
		if (boundHost && boundHost !== host) throw new PluginDefinitionAlreadyBoundError(pluginId, boundHost.state);
		definitionLeases.set(identity, host);
		return identity;
	}
	function releasePluginDefinitionLease(definition, host) {
		const identity = resolvePluginDefinitionIdentity(definition);
		if (definitionLeases.get(identity) === host) definitionLeases.delete(identity);
	}

// dist/esm/plugin-kernel/official-plugin-package-hints.js
	const OFFICIAL_PLUGIN_PACKAGE_HINTS = Object.freeze([
		Object.freeze({
			pluginId: "foundation:overlay",
			packageName: "@bensitu/image-editor/plugins/overlay"
		}),
		Object.freeze({
			pluginId: "foundation:annotation",
			packageName: "@bensitu/image-editor/plugins/annotation"
		}),
		Object.freeze({
			pluginId: "plugin:transform",
			packageName: "@bensitu/image-editor/plugins/transform"
		}),
		Object.freeze({
			pluginId: "plugin:mask",
			packageName: "@bensitu/image-editor/plugins/mask"
		}),
		Object.freeze({
			pluginId: "plugin:history",
			packageName: "@bensitu/image-editor/plugins/history"
		}),
		Object.freeze({
			pluginId: "plugin:filters",
			packageName: "@bensitu/image-editor/plugins/filters"
		}),
		Object.freeze({
			pluginId: "plugin:crop",
			packageName: "@bensitu/image-editor/plugins/crop"
		}),
		Object.freeze({
			pluginId: "plugin:mosaic",
			packageName: "@bensitu/image-editor/plugins/mosaic"
		}),
		Object.freeze({
			pluginId: "annotation:text",
			packageName: "@bensitu/image-editor/plugins/annotation-text"
		}),
		Object.freeze({
			pluginId: "annotation:shape",
			packageName: "@bensitu/image-editor/plugins/annotation-shape"
		}),
		Object.freeze({
			pluginId: "annotation:draw",
			packageName: "@bensitu/image-editor/plugins/annotation-draw"
		}),
		Object.freeze({
			pluginId: "plugin:overlay-state",
			packageName: "@bensitu/image-editor/plugins/overlay-state"
		}),
		Object.freeze({
			pluginId: "plugin:dom-controls",
			packageName: "@bensitu/image-editor/plugins/dom-controls"
		}),
		Object.freeze({
			pluginId: "plugin:canvas-interactions",
			packageName: "@bensitu/image-editor/plugins/canvas-interactions"
		})
	]);
	const packageHintsByPluginId = new Map(OFFICIAL_PLUGIN_PACKAGE_HINTS.map(({ pluginId, packageName }) => [pluginId, packageName]));
	function getOfficialPluginPackageHint(pluginId) {
		return packageHintsByPluginId.get(pluginId);
	}

// dist/esm/plugin-kernel/plugin-state-store.js
	function assertStateKey(key) {
		if (key.trim().length === 0 || key.trim() !== key) throw new InvalidPluginDefinitionError("Plugin state keys must be non-empty trimmed strings.");
	}
	var PluginStateStore = class {
		constructor() {
			Object.defineProperty(this, "stateByPlugin", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "activePluginIds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		createScoped(pluginId, registerCleanup, registerFinalizer, isScopeActive) {
			this.assertActive("create plugin state");
			assertPluginIdentifier(pluginId, "Plugin state owner id");
			if (this.activePluginIds.has(pluginId)) throw new InvalidPluginDefinitionError(`Plugin state scope "${pluginId}" is already active.`, pluginId);
			this.activePluginIds.add(pluginId);
			let active = true;
			let cleanupRegistered = false;
			const cleanup = createDisposable(() => {
				this.stateByPlugin.delete(pluginId);
			});
			try {
				registerFinalizer(createDisposable(() => {
					this.stateByPlugin.delete(pluginId);
					this.activePluginIds.delete(pluginId);
					active = false;
				}));
			} catch (error) {
				this.activePluginIds.delete(pluginId);
				throw error;
			}
			const assertScopedActive = () => {
				this.assertActive("access plugin state");
				if (!active || !isScopeActive()) throw new PluginKernelDisposedError(`access state for plugin "${pluginId}"`);
			};
			const activate = () => {
				assertScopedActive();
				if (!cleanupRegistered) {
					registerCleanup(cleanup);
					cleanupRegistered = true;
				}
				let namespace = this.stateByPlugin.get(pluginId);
				if (!namespace) {
					namespace = /* @__PURE__ */ new Map();
					this.stateByPlugin.set(pluginId, namespace);
				}
				return namespace;
			};
			return Object.freeze({
				has: (key) => {
					var _a, _b;
					assertStateKey(key);
					assertScopedActive();
					return (_b = (_a = this.stateByPlugin.get(pluginId)) === null || _a === void 0 ? void 0 : _a.has(key)) !== null && _b !== void 0 ? _b : false;
				},
				get: (key) => {
					var _a;
					assertStateKey(key);
					assertScopedActive();
					return (_a = this.stateByPlugin.get(pluginId)) === null || _a === void 0 ? void 0 : _a.get(key);
				},
				set: (key, value) => {
					assertStateKey(key);
					activate().set(key, value);
				},
				delete: (key) => {
					var _a, _b;
					assertStateKey(key);
					assertScopedActive();
					return (_b = (_a = this.stateByPlugin.get(pluginId)) === null || _a === void 0 ? void 0 : _a.delete(key)) !== null && _b !== void 0 ? _b : false;
				},
				clear: () => {
					var _a;
					assertScopedActive();
					(_a = this.stateByPlugin.get(pluginId)) === null || _a === void 0 || _a.clear();
				}
			});
		}
		hasPluginState(pluginId) {
			this.assertActive("inspect plugin state");
			return this.stateByPlugin.has(pluginId);
		}
		dispose() {
			if (this.disposed) return;
			this.stateByPlugin.clear();
			this.activePluginIds.clear();
			this.disposed = true;
		}
		assertActive(operation) {
			if (this.disposed) throw new PluginKernelDisposedError(operation);
		}
	};

// dist/esm/plugin-kernel/registration-scope.js
	var RegistrationScope = class {
		constructor(pluginId, options = {}) {
			Object.defineProperty(this, "pluginId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: pluginId
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "transactionId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "entries", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "finalizers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "state", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "open"
			});
			assertPluginIdentifier(pluginId, "RegistrationScope Plugin id");
			this.transactionId = Symbol(`plugin-install:${pluginId}`);
		}
		get active() {
			return this.state !== "disposed";
		}
		assertOpen(operation = "register installation resources") {
			if (this.state !== "open") throw new PluginKernelStateError(operation, `registration-scope:${this.state}`);
		}
		add(disposable) {
			this.assertOpen();
			this.entries.push({
				disposable,
				rollbackOnly: false
			});
			return disposable;
		}
		addRollback(disposable) {
			this.assertOpen();
			this.entries.push({
				disposable,
				rollbackOnly: true
			});
			return disposable;
		}
		addFinalizer(disposable) {
			this.assertOpen();
			this.finalizers.push(disposable);
			return disposable;
		}
		addCleanup(cleanup) {
			return this.add(createDisposable(cleanup));
		}
		commit() {
			var _a;
			this.assertOpen("commit plugin installation");
			for (const entry of this.entries) if (!entry.rollbackOnly && "commit" in entry.disposable) entry.disposable.commit();
			for (let index = this.entries.length - 1; index >= 0; index -= 1) if ((_a = this.entries[index]) === null || _a === void 0 ? void 0 : _a.rollbackOnly) this.entries.splice(index, 1);
			this.state = "committed";
		}
		async rollback() {
			if (this.state === "disposed") return [];
			const errors = [...await disposeInReverse(this.entries.map((entry) => entry.disposable), {
				pluginId: this.pluginId,
				...this.options
			}), ...await disposeInReverse(this.finalizers, {
				pluginId: this.pluginId,
				...this.options
			})];
			this.entries.length = 0;
			this.finalizers.length = 0;
			this.state = "disposed";
			return errors;
		}
		rollbackSync() {
			if (this.state === "disposed") return Object.freeze([]);
			const errors = [...disposeInReverseSync(this.entries.map((entry) => entry.disposable), {
				pluginId: this.pluginId,
				...this.options
			}), ...disposeInReverseSync(this.finalizers, {
				pluginId: this.pluginId,
				...this.options
			})];
			this.entries.length = 0;
			this.finalizers.length = 0;
			this.state = "disposed";
			return Object.freeze(errors);
		}
		async dispose() {
			if (this.state === "disposed") return;
			const errors = [...await disposeInReverse(this.entries.map((entry) => entry.disposable), {
				pluginId: this.pluginId,
				...this.options
			}), ...await disposeInReverse(this.finalizers, {
				pluginId: this.pluginId,
				...this.options
			})];
			this.entries.length = 0;
			this.finalizers.length = 0;
			this.state = "disposed";
			if (errors.length > 0) throw new PluginAggregateError(`[ImageEditor] Plugin "${this.pluginId}" cleanup failed.`, errors, { pluginId: this.pluginId });
		}
		disposeSync() {
			if (this.state === "disposed") return;
			const errors = this.rollbackSync();
			if (errors.length > 0) throw new PluginAggregateError(`[ImageEditor] Plugin "${this.pluginId}" synchronous cleanup failed.`, errors, { pluginId: this.pluginId });
		}
	};

// dist/esm/plugin-kernel/tool-coordinator.js
	var ToolCoordinator = class {
		constructor(options = {}) {
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "tools", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "statusListeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "active", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "lastPublishedActiveToolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "transitioning", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "transitionCompletion", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(definition, ownerPluginId) {
			this.assertActive("register a tool");
			if (!isRuntimeIdentifier(ownerPluginId)) throw new ToolRegistrationError("Invalid Tool owner Runtime ID.", ownerPluginId);
			if (!isRuntimeIdentifier(definition.id)) throw new ToolRegistrationError("Invalid Tool Runtime ID.", ownerPluginId);
			const existing = this.tools.get(definition.id);
			if (existing) throw new ToolRegistrationError(`Tool "${definition.id}" is already registered by "${existing.ownerPluginId}".`, ownerPluginId);
			const record = {
				definition,
				ownerPluginId,
				context: Object.freeze({
					toolId: definition.id,
					ownerPluginId
				})
			};
			this.tools.set(definition.id, record);
			return createDisposable(() => this.disposeRegistration(record));
		}
		disposeSync() {
			if (this.disposed) return;
			let exitError = null;
			try {
				const current = this.active;
				this.active = null;
				this.notifyActivityChange();
				if (current) {
					const result = current.definition.exit("host-dispose", current.context);
					if (isPromiseLike$1(result)) {
						Promise.resolve(result).catch((error) => {
							reportErrorSafely(this.options.errorSink, error);
						});
						throw new ToolTransitionError(current.definition.id, "returned a Promise during synchronous host disposal", current.ownerPluginId);
					}
				}
			} catch (error) {
				exitError = normalizeThrownError(error, "[ImageEditor] Tool disposal failed with a non-Error value.");
			} finally {
				this.active = null;
				this.tools.clear();
				this.statusListeners.clear();
				this.disposed = true;
			}
			if (exitError) throw exitError;
		}
		async enter(toolId, requesterPluginId) {
			this.assertActive("enter a tool");
			const next = this.tools.get(toolId);
			if (!next) throw new ToolTransitionError(toolId, "is not registered", requesterPluginId);
			if (requesterPluginId && requesterPluginId !== next.ownerPluginId) throw new ToolTransitionError(toolId, `belongs to "${next.ownerPluginId}", not "${requesterPluginId}"`, requesterPluginId);
			if (this.active === next) return;
			await this.runTransition(toolId, async () => {
				if (this.active) await this.exitCurrent("switch");
				try {
					await next.definition.enter(next.context);
					this.active = next;
					this.notifyActivityChange();
				} catch (error) {
					this.active = null;
					this.notifyActivityChange();
					const transitionError = new ToolTransitionError(toolId, "failed to enter", next.ownerPluginId, error);
					reportErrorSafely(this.options.errorSink, transitionError);
					throw transitionError;
				}
			});
		}
		async exit(reason = "requested") {
			this.assertActive("exit a tool");
			if (!this.active) return;
			await this.runTransition(this.active.definition.id, () => this.exitCurrent(reason));
		}
		getActiveToolId() {
			var _a, _b;
			this.assertActive("inspect active tool state");
			return (_b = (_a = this.active) === null || _a === void 0 ? void 0 : _a.definition.id) !== null && _b !== void 0 ? _b : null;
		}
		canRunOperation(operationId) {
			var _a;
			this.assertActive("check tool operation policy");
			if (!((_a = this.active) === null || _a === void 0 ? void 0 : _a.definition.canRunOperation)) return true;
			try {
				return this.active.definition.canRunOperation(operationId);
			} catch (error) {
				const transitionError = new ToolTransitionError(this.active.definition.id, `operation policy failed for "${operationId}"`, this.active.ownerPluginId, error);
				reportErrorSafely(this.options.errorSink, transitionError);
				return false;
			}
		}
		subscribe(listener, options = {}) {
			this.assertActive("subscribe to tool state");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Tool status listener must be a function.");
			this.statusListeners.add(listener);
			if (options.emitCurrent !== false) this.invokeStatusListener(listener, this.status());
			return createDisposable(() => {
				this.statusListeners.delete(listener);
			});
		}
		async dispose() {
			if (this.disposed) return;
			let exitError = null;
			try {
				await this.waitForTransition();
				if (this.active) await this.exitCurrent("host-dispose");
			} catch (error) {
				exitError = normalizeThrownError(error, "[ImageEditor] Tool disposal failed with a non-Error value.");
			} finally {
				this.active = null;
				this.tools.clear();
				this.statusListeners.clear();
				this.disposed = true;
			}
			if (exitError) throw exitError;
		}
		async exitCurrent(reason) {
			const current = this.active;
			if (!current) return;
			try {
				await current.definition.exit(reason, current.context);
			} catch (error) {
				const transitionError = new ToolTransitionError(current.definition.id, `failed to exit for reason "${reason}"`, current.ownerPluginId, error);
				reportErrorSafely(this.options.errorSink, transitionError);
				throw transitionError;
			} finally {
				if (this.active === current) this.active = null;
				this.notifyActivityChange();
			}
		}
		async runTransition(toolId, task) {
			if (this.transitioning) throw new ToolTransitionError(toolId, "cannot transition while another transition is active");
			this.transitioning = true;
			let completeTransition = () => void 0;
			this.transitionCompletion = new Promise((resolve) => {
				completeTransition = resolve;
			});
			try {
				await task();
			} finally {
				completeTransition();
				this.transitionCompletion = null;
				this.transitioning = false;
			}
		}
		async disposeRegistration(record) {
			await this.waitForTransition();
			try {
				if (this.active === record) await this.runTransition(record.definition.id, () => this.exitCurrent("plugin-dispose"));
			} finally {
				if (this.tools.get(record.definition.id) === record) this.tools.delete(record.definition.id);
			}
		}
		async waitForTransition() {
			while (this.transitionCompletion) await this.transitionCompletion;
		}
		notifyActivityChange() {
			var _a, _b, _c, _d;
			const activeToolId = (_b = (_a = this.active) === null || _a === void 0 ? void 0 : _a.definition.id) !== null && _b !== void 0 ? _b : null;
			if (activeToolId !== this.lastPublishedActiveToolId) {
				this.lastPublishedActiveToolId = activeToolId;
				const status = this.status();
				for (const listener of [...this.statusListeners]) this.invokeStatusListener(listener, status);
			}
			try {
				(_d = (_c = this.options).activitySink) === null || _d === void 0 || _d.call(_c);
			} catch {}
		}
		status() {
			var _a, _b;
			return Object.freeze({ activeToolId: (_b = (_a = this.active) === null || _a === void 0 ? void 0 : _a.definition.id) !== null && _b !== void 0 ? _b : null });
		}
		invokeStatusListener(listener, status) {
			try {
				const result = listener(status);
				if (isPromiseLike$1(result)) Promise.resolve(result).catch((error) => {
					reportErrorSafely(this.options.errorSink, error);
				});
			} catch (error) {
				reportErrorSafely(this.options.errorSink, error);
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new PluginKernelDisposedError(operation);
		}
	};

// dist/esm/plugin-kernel/plugin-manager.js
	const LIFECYCLE_TIMEOUT_MS = 15e3;
	async function runLifecycleHook(task, parentSignal) {
		const controller = new AbortController();
		let rejectAborted = () => void 0;
		const aborted = new Promise((_resolve, reject) => {
			rejectAborted = reject;
		});
		const rejectOnAbort = () => rejectAborted(controller.signal.reason);
		const abort = () => controller.abort(parentSignal === null || parentSignal === void 0 ? void 0 : parentSignal.reason);
		parentSignal === null || parentSignal === void 0 || parentSignal.addEventListener("abort", abort, { once: true });
		if (parentSignal === null || parentSignal === void 0 ? void 0 : parentSignal.aborted) abort();
		const timeout = setTimeout(() => controller.abort(/* @__PURE__ */ new Error(`Plugin lifecycle hook timed out after ${LIFECYCLE_TIMEOUT_MS}ms.`)), LIFECYCLE_TIMEOUT_MS);
		try {
			controller.signal.throwIfAborted();
			controller.signal.addEventListener("abort", rejectOnAbort, { once: true });
			await Promise.race([new Promise((resolve) => resolve(task(controller.signal))), aborted]);
		} finally {
			clearTimeout(timeout);
			controller.signal.removeEventListener("abort", rejectOnAbort);
			parentSignal === null || parentSignal === void 0 || parentSignal.removeEventListener("abort", abort);
		}
	}
	function createPluginCleanupTraversal(installationOrder, installed, toolCoordinator, operationRegistry, eventBus, capabilityRegistry, stateStore) {
		const records = [...installationOrder].reverse().map((pluginId) => installed.get(pluginId)).filter((record) => record !== void 0);
		const kernelTargets = Object.freeze([
			{
				disposable: toolCoordinator,
				disposeSync: () => toolCoordinator.disposeSync()
			},
			{
				disposable: operationRegistry,
				disposeSync: () => {
					operationRegistry.dispose();
				}
			},
			{
				disposable: eventBus,
				disposeSync: () => {
					eventBus.dispose();
				}
			},
			{
				disposable: capabilityRegistry,
				disposeSync: () => {
					capabilityRegistry.dispose();
				}
			},
			{
				disposable: stateStore,
				disposeSync: () => {
					stateStore.dispose();
				}
			}
		]);
		return Object.freeze({
			records: Object.freeze(records),
			kernelTargets
		});
	}
	function recordPluginCleanupError(errors, errorSink, error) {
		errors.push(error);
		reportErrorSafely(errorSink, error);
	}
	function releasePluginCleanupRecord(record, owner) {
		releasePluginDefinitionLease(record.plugin, owner);
	}
	function clearInstalledPluginRecords(installed, installationOrder) {
		installed.clear();
		installationOrder.length = 0;
	}
	function isPluginApi(value) {
		return typeof value === "object" && value !== null || typeof value === "function";
	}
	function sameArray(left, right, equal) {
		if (left === void 0 || right === void 0) return left === right;
		return left.length === right.length && left.every((leftValue, index) => equal(leftValue, right[index]));
	}
	function sameInstallationDefinition(left, right) {
		return left.ref === right.ref && left.manifest.id === right.manifest.id && left.manifest.version === right.manifest.version && left.manifest.apiVersion === right.manifest.apiVersion && left.manifest.engine === right.manifest.engine && sameArray(left.manifest.requiresPlugins, right.manifest.requiresPlugins, (leftRef, rightRef) => leftRef === rightRef) && sameArray(left.manifest.requires, right.manifest.requires, (leftRequirement, rightRequirement) => leftRequirement.token === rightRequirement.token && leftRequirement.range === rightRequirement.range) && sameArray(left.manifest.optional, right.manifest.optional, (leftRequirement, rightRequirement) => leftRequirement.token === rightRequirement.token && leftRequirement.range === rightRequirement.range) && sameArray(left.manifest.permissions, right.manifest.permissions, (leftPermission, rightPermission) => leftPermission === rightPermission) && left.setupMode === right.setupMode && left.setup === right.setup && left.onInit === right.onInit && left.onImageLoaded === right.onImageLoaded && left.onImageCleared === right.onImageCleared && left.onDispose === right.onDispose;
	}
	var PluginManager = class {
		constructor(options = {}) {
			var _a;
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "capabilityRegistry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "operationRegistry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "toolCoordinator", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "eventBus", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "stateStore", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new PluginStateStore()
			});
			Object.defineProperty(this, "installed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "installationOrder", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "hostState", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "created"
			});
			Object.defineProperty(this, "topLevelInstallActive", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposePromise", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			this.operationRegistry = new OperationRegistry(options.activitySink);
			this.capabilityRegistry = new CapabilityRegistry(options);
			this.toolCoordinator = new ToolCoordinator(Object.freeze({
				...options.errorSink ? { errorSink: options.errorSink } : {},
				...options.activitySink ? { activitySink: options.activitySink } : {}
			}));
			this.eventBus = new CommittedEventBus(options);
			try {
				for (const provider of (_a = options.hostCapabilities) !== null && _a !== void 0 ? _a : []) this.capabilityRegistry.provideHost(provider.token, provider.implementation, provider.providerId, provider.requiredPermission);
			} catch (error) {
				for (const dispose of [
					() => this.eventBus.dispose(),
					() => this.toolCoordinator.disposeSync(),
					() => this.operationRegistry.dispose(),
					() => this.capabilityRegistry.dispose(),
					() => this.stateStore.dispose()
				]) try {
					dispose();
				} catch (cleanupError) {
					reportErrorSafely(options.errorSink, cleanupError);
				}
				throw error;
			}
		}
		get state() {
			return this.hostState;
		}
		install(plugin) {
			return Promise.reject(new PluginKernelStateError("install an asynchronous Plugin", this.hostState));
		}
		installSync(plugin) {
			return this.installSyncForHost(plugin).api;
		}
		installSyncForHost(plugin) {
			this.assertCanInstall();
			if (this.topLevelInstallActive) throw new PluginKernelStateError("start a concurrent plugin installation", this.hostState);
			this.topLevelInstallActive = true;
			try {
				const outcome = this.performInstallSync(plugin);
				return Object.freeze({
					api: outcome.api,
					installedPlugin: outcome.installedPlugin
				});
			} finally {
				this.topLevelInstallActive = false;
			}
		}
		installBatchSync(plugins) {
			this.assertCanInstall();
			if (this.topLevelInstallActive) throw new PluginKernelStateError("start a concurrent plugin installation", this.hostState);
			this.topLevelInstallActive = true;
			try {
				const prepared = this.prepareBatch(plugins);
				const visibleTransactions = /* @__PURE__ */ new Set();
				const pendingRecords = [];
				try {
					for (const entry of prepared.ordered) {
						const record = this.performPendingInstallSync(entry.plugin, visibleTransactions);
						pendingRecords.push(record);
						prepared.apisByPluginId.set(entry.plugin.ref.id, record.api);
					}
					for (const record of pendingRecords) record.scope.commit();
					for (const record of pendingRecords) {
						const pluginId = record.plugin.ref.id;
						this.installed.set(pluginId, record);
						this.installationOrder.push(pluginId);
					}
				} catch (cause) {
					const cleanupErrors = [...cause instanceof PluginSetupError ? cause.cleanupErrors : [], ...this.rollbackPendingBatchSync(pendingRecords)];
					throw new PluginBatchInstallError(cause, cleanupErrors);
				}
				return Object.freeze({
					apisByPluginId: prepared.apisByPluginId,
					installedPlugins: Object.freeze(pendingRecords.map((record) => record.plugin))
				});
			} finally {
				this.topLevelInstallActive = false;
			}
		}
		get(ref) {
			this.assertUsable("query a plugin");
			const record = this.installed.get(ref.id);
			if (!record || record.refObject !== ref) return null;
			return record.api;
		}
		require(ref) {
			const api = this.get(ref);
			if (api === null) throw new PluginNotInstalledError(ref.id);
			return api;
		}
		getById(pluginId) {
			var _a, _b;
			this.assertUsable("query a plugin by id");
			return (_b = (_a = this.installed.get(pluginId)) === null || _a === void 0 ? void 0 : _a.api) !== null && _b !== void 0 ? _b : null;
		}
		has(refOrId) {
			this.assertUsable("inspect installed plugins");
			if (typeof refOrId === "string") return this.installed.has(refOrId);
			const record = this.installed.get(refOrId.id);
			return (record === null || record === void 0 ? void 0 : record.refObject) === refOrId;
		}
		hasOperation(operationId) {
			return this.operationRegistry.has(operationId);
		}
		getOperationForHost(operationId) {
			return this.operationRegistry.get(operationId);
		}
		registerHostOperation(definition) {
			this.assertCanInstall();
			return this.operationRegistry.register(definition, "core:host");
		}
		beginOperationForHost(operationId) {
			if (!this.canRunOperation(operationId)) throw new PluginKernelStateError(`run operation "${operationId}" while the active tool rejects it`, this.hostState);
			return this.operationRegistry.beginForHost(operationId);
		}
		runOperationForHost(operationId, args, task, options = {}) {
			if (!this.canRunOperation(operationId)) return Promise.reject(new PluginKernelStateError(`run operation "${operationId}" while the active tool rejects it`, this.hostState));
			return this.operationRegistry.runForHost(operationId, args, task, options);
		}
		waitForOperations() {
			return this.operationRegistry.waitForIdle();
		}
		hasRunningOperations() {
			return this.operationRegistry.hasInFlightOperations();
		}
		abortOperationsForHost(reason) {
			return this.operationRegistry.abortAll(reason);
		}
		suspendOperationsForHost(reason) {
			return this.operationRegistry.suspend(reason);
		}
		exitActiveToolForHost() {
			return this.toolCoordinator.exit("host-dispose");
		}
		emitCommitted(eventName, payload) {
			return this.eventBus.emitCommitted(eventName, payload);
		}
		onCommittedForHost(eventName, listener) {
			return this.eventBus.on(eventName, listener);
		}
		getActiveToolIdForHost() {
			return this.toolCoordinator.getActiveToolId();
		}
		async initialize() {
			var _a;
			this.assertUsable("initialize the Plugin Kernel");
			if (this.hostState !== "created" || this.topLevelInstallActive) throw new PluginKernelStateError("initialize the Plugin Kernel", this.hostState);
			this.hostState = "initializing";
			try {
				for (const pluginId of this.installationOrder) {
					const record = this.installed.get(pluginId);
					if (!(record === null || record === void 0 ? void 0 : record.plugin.onInit)) continue;
					try {
						await runLifecycleHook(() => {
							var _a, _b;
							return (_b = (_a = record.plugin).onInit) === null || _b === void 0 ? void 0 : _b.call(_a, record.lifecycleContext);
						});
					} catch (error) {
						throw new PluginLifecycleError(pluginId, "init", error);
					}
				}
				this.hostState = "initialized";
			} catch (error) {
				this.hostState = "disposing";
				const cleanup = (async () => {
					const cleanupErrors = await this.cleanupAll();
					this.hostState = "disposed";
					return cleanupErrors;
				})();
				this.disposePromise = cleanup.then(() => void 0);
				const cleanupErrors = await cleanup;
				const lifecycleError = error instanceof PluginLifecycleError ? error : new PluginLifecycleError("plugin-kernel", "init", error);
				throw new PluginLifecycleError((_a = lifecycleError.pluginId) !== null && _a !== void 0 ? _a : "plugin-kernel", "init", lifecycleError.cause, cleanupErrors);
			}
		}
		initializeSync() {
			var _a;
			this.assertUsable("initialize the Plugin Kernel");
			if (this.hostState !== "created" || this.topLevelInstallActive) throw new PluginKernelStateError("initialize the Plugin Kernel", this.hostState);
			this.hostState = "initializing";
			try {
				for (const pluginId of this.installationOrder) {
					const record = this.installed.get(pluginId);
					if (!(record === null || record === void 0 ? void 0 : record.plugin.onInit)) continue;
					const result = record.plugin.onInit(record.lifecycleContext);
					if (isPromiseLike$1(result)) throw new PluginLifecycleError(pluginId, "init", /* @__PURE__ */ new Error("Synchronous plugin onInit returned a Promise."));
				}
				this.hostState = "initialized";
			} catch (error) {
				this.hostState = "disposing";
				const cleanupErrors = this.cleanupAllSync();
				this.hostState = "disposed";
				const lifecycleError = error instanceof PluginLifecycleError ? error : new PluginLifecycleError("plugin-kernel", "init", error);
				throw new PluginLifecycleError((_a = lifecycleError.pluginId) !== null && _a !== void 0 ? _a : "plugin-kernel", "init", lifecycleError.cause, cleanupErrors);
			}
		}
		async notifyImageLoaded(image, signal) {
			var _a;
			this.assertLifecycleReady("notify plugins that an image loaded");
			const notificationSignal = signal !== null && signal !== void 0 ? signal : new AbortController().signal;
			for (const pluginId of this.installationOrder) {
				notificationSignal.throwIfAborted();
				const record = this.installed.get(pluginId);
				if (!(record === null || record === void 0 ? void 0 : record.plugin.onImageLoaded)) continue;
				const context = Object.freeze({
					...record.lifecycleContext,
					signal: notificationSignal
				});
				try {
					await runLifecycleHook((hookSignal) => {
						var _a, _b;
						return (_b = (_a = record.plugin).onImageLoaded) === null || _b === void 0 ? void 0 : _b.call(_a, image, {
							...context,
							signal: hookSignal
						});
					}, notificationSignal);
				} catch (error) {
					if (notificationSignal.aborted) throw (_a = notificationSignal.reason) !== null && _a !== void 0 ? _a : error;
					throw new PluginLifecycleError(pluginId, "image-loaded", error);
				}
				notificationSignal.throwIfAborted();
			}
		}
		async notifyImageCleared(signal) {
			var _a;
			this.assertLifecycleReady("notify plugins that an image cleared");
			const notificationSignal = signal !== null && signal !== void 0 ? signal : new AbortController().signal;
			for (const pluginId of this.installationOrder) {
				notificationSignal.throwIfAborted();
				const record = this.installed.get(pluginId);
				if (!(record === null || record === void 0 ? void 0 : record.plugin.onImageCleared)) continue;
				const context = Object.freeze({
					...record.lifecycleContext,
					signal: notificationSignal
				});
				try {
					await runLifecycleHook((hookSignal) => {
						var _a, _b;
						return (_b = (_a = record.plugin).onImageCleared) === null || _b === void 0 ? void 0 : _b.call(_a, {
							...context,
							signal: hookSignal
						});
					}, notificationSignal);
				} catch (error) {
					if (notificationSignal.aborted) throw (_a = notificationSignal.reason) !== null && _a !== void 0 ? _a : error;
					throw new PluginLifecycleError(pluginId, "image-cleared", error);
				}
				notificationSignal.throwIfAborted();
			}
		}
		dispose() {
			var _a;
			if (this.hostState === "disposed") return Promise.resolve();
			if (this.hostState === "disposing") return (_a = this.disposePromise) !== null && _a !== void 0 ? _a : Promise.resolve();
			if (this.hostState === "initializing") return Promise.reject(new PluginKernelStateError("dispose the Plugin Kernel", this.hostState));
			this.hostState = "disposing";
			this.disposePromise = this.performDispose();
			return this.disposePromise;
		}
		disposeSync() {
			if (this.hostState === "disposed") return;
			if (this.hostState === "disposing" || this.hostState === "initializing") throw new PluginKernelStateError("dispose the Plugin Kernel synchronously", this.hostState);
			if (this.operationRegistry.hasInFlightOperations()) throw new PluginKernelStateError("dispose the Plugin Kernel synchronously while operations are running", this.hostState);
			this.hostState = "disposing";
			const errors = this.cleanupAllSync();
			this.hostState = "disposed";
			if (errors.length > 0) throw new PluginAggregateError("[ImageEditor] Plugin Kernel synchronous disposal completed with cleanup errors.", errors);
		}
		prepareBatch(inputs) {
			var _a;
			if (!Array.isArray(inputs) || inputs.length === 0) throw new InvalidPluginDefinitionError("Plugin batch must contain at least one Plugin.");
			const candidatesById = /* @__PURE__ */ new Map();
			const normalizedInputs = /* @__PURE__ */ new WeakMap();
			const apisByPluginId = /* @__PURE__ */ new Map();
			for (const input of inputs) {
				const cacheKey = (typeof input === "object" || typeof input === "function") && input !== null ? input : null;
				let plugin = cacheKey ? normalizedInputs.get(cacheKey) : void 0;
				if (!plugin) {
					plugin = this.normalizePluginDefinition(input);
					if (cacheKey) normalizedInputs.set(cacheKey, plugin);
				}
				const pluginId = plugin.ref.id;
				const existing = this.installed.get(pluginId);
				if (existing) {
					if (!sameInstallationDefinition(existing.plugin, plugin)) throw new PluginDefinitionConflictError(pluginId);
					apisByPluginId.set(pluginId, existing.api);
					continue;
				}
				const duplicate = candidatesById.get(pluginId);
				if (duplicate) {
					if (!sameInstallationDefinition(duplicate.plugin, plugin)) throw new PluginDefinitionConflictError(pluginId);
					continue;
				}
				candidatesById.set(pluginId, { plugin });
			}
			const candidates = [...candidatesById.values()];
			const dependencies = /* @__PURE__ */ new Map();
			for (const candidate of candidates) {
				const pluginDependencies = /* @__PURE__ */ new Set();
				for (const dependency of (_a = candidate.plugin.manifest.requiresPlugins) !== null && _a !== void 0 ? _a : []) {
					const installedDependency = this.installed.get(dependency.id);
					if ((installedDependency === null || installedDependency === void 0 ? void 0 : installedDependency.refObject) === dependency) continue;
					const batchDependency = candidatesById.get(dependency.id);
					if ((batchDependency === null || batchDependency === void 0 ? void 0 : batchDependency.plugin.ref) === dependency) {
						pluginDependencies.add(dependency.id);
						continue;
					}
					throw this.createDependencyError(candidate.plugin.ref.id, dependency, [...this.installed.keys(), ...candidatesById.keys()]);
				}
				dependencies.set(candidate.plugin.ref.id, pluginDependencies);
			}
			const remaining = new Set(candidatesById.keys());
			const ordered = [];
			while (remaining.size > 0) {
				const next = candidates.find((candidate) => {
					var _a;
					return remaining.has(candidate.plugin.ref.id) && [...(_a = dependencies.get(candidate.plugin.ref.id)) !== null && _a !== void 0 ? _a : []].every((dependencyId) => !remaining.has(dependencyId));
				});
				if (!next) throw new PluginDependencyCycleError(this.findDependencyCycle(remaining, dependencies));
				remaining.delete(next.plugin.ref.id);
				ordered.push(next);
			}
			return {
				ordered: Object.freeze(ordered),
				apisByPluginId
			};
		}
		findDependencyCycle(remaining, dependencies) {
			const visited = /* @__PURE__ */ new Set();
			const visiting = /* @__PURE__ */ new Set();
			const stack = [];
			const visit = (pluginId) => {
				var _a;
				if (visiting.has(pluginId)) {
					const start = stack.indexOf(pluginId);
					return Object.freeze([...stack.slice(start), pluginId]);
				}
				if (visited.has(pluginId)) return null;
				visiting.add(pluginId);
				stack.push(pluginId);
				for (const dependencyId of (_a = dependencies.get(pluginId)) !== null && _a !== void 0 ? _a : []) {
					if (!remaining.has(dependencyId)) continue;
					const cycle = visit(dependencyId);
					if (cycle) return cycle;
				}
				stack.pop();
				visiting.delete(pluginId);
				visited.add(pluginId);
				return null;
			};
			for (const pluginId of remaining) {
				const cycle = visit(pluginId);
				if (cycle) return cycle;
			}
			throw new PluginKernelStateError("resolve Plugin dependency order without a detectable cycle", this.hostState);
		}
		performPendingInstallSync(plugin, visibleTransactions) {
			if (plugin.setupMode !== "sync") throw new InvalidPluginDefinitionError(`Plugin "${plugin.ref.id}" must declare setupMode "sync" for install().`, plugin.ref.id);
			const { required, optional } = this.resolveCapabilities(plugin, visibleTransactions);
			acquirePluginDefinitionLease(plugin, this, plugin.ref.id);
			const scope = new RegistrationScope(plugin.ref.id, this.options);
			visibleTransactions.add(scope.transactionId);
			try {
				const contexts = this.createContexts(plugin.ref, scope, required, optional);
				const api = plugin.setup(contexts.setup);
				if (isPromiseLike$1(api)) throw new InvalidPluginDefinitionError(`Plugin "${plugin.ref.id}" returned a Promise from synchronous setup.`, plugin.ref.id);
				if (!isPluginApi(api)) throw new InvalidPluginDefinitionError(`Plugin "${plugin.ref.id}" setup must return a non-null object or function API.`, plugin.ref.id);
				return {
					plugin,
					refObject: plugin.ref,
					api,
					scope,
					lifecycleContext: contexts.lifecycle
				};
			} catch (error) {
				visibleTransactions.delete(scope.transactionId);
				const cleanupErrors = scope.rollbackSync();
				releasePluginDefinitionLease(plugin, this);
				throw new PluginSetupError(plugin.ref.id, error, cleanupErrors);
			}
		}
		rollbackPendingBatchSync(pendingRecords) {
			const cleanupErrors = [];
			for (const record of [...pendingRecords].reverse()) {
				if (record.plugin.onDispose) try {
					const result = record.plugin.onDispose(record.lifecycleContext);
					if (isPromiseLike$1(result)) {
						Promise.resolve(result).catch((error) => {
							reportErrorSafely(this.options.errorSink, error);
						});
						throw new Error("Synchronous Plugin onDispose returned a Promise.");
					}
				} catch (error) {
					cleanupErrors.push(new PluginLifecycleError(record.plugin.ref.id, "dispose", error));
				}
				cleanupErrors.push(...record.scope.rollbackSync());
				releasePluginDefinitionLease(record.plugin, this);
			}
			return Object.freeze(cleanupErrors);
		}
		createDependencyError(consumerPluginId, dependency, availablePluginIds) {
			const packageHint = getOfficialPluginPackageHint(dependency.id);
			return new PluginDependencyError({
				consumerPluginId,
				dependencyId: dependency.id,
				requiredApiVersion: dependency.apiVersion,
				availablePluginIds: Object.freeze([...new Set(availablePluginIds)].sort()),
				...packageHint ? { packageHint } : {},
				planHint: "Pass the dependency to install([...]) or include it in composePlugins(...)."
			});
		}
		assertPluginDependenciesInstalled(plugin) {
			var _a;
			for (const dependency of (_a = plugin.manifest.requiresPlugins) !== null && _a !== void 0 ? _a : []) {
				const installedDependency = this.installed.get(dependency.id);
				if ((installedDependency === null || installedDependency === void 0 ? void 0 : installedDependency.refObject) === dependency) continue;
				throw this.createDependencyError(plugin.ref.id, dependency, [...this.installed.keys()]);
			}
		}
		performInstallSync(input) {
			const plugin = this.normalizePluginDefinition(input);
			if (plugin.setupMode !== "sync") throw new InvalidPluginDefinitionError(`Plugin "${plugin.ref.id}" must declare setupMode "sync" for installSync().`, plugin.ref.id);
			const pluginId = plugin.ref.id;
			if (this.installed.get(pluginId)) throw new PluginAlreadyInstalledError(pluginId);
			this.assertPluginDependenciesInstalled(plugin);
			const { required, optional } = this.resolveCapabilities(plugin);
			acquirePluginDefinitionLease(plugin, this, pluginId);
			const scope = new RegistrationScope(pluginId, this.options);
			try {
				const contexts = this.createContexts(plugin.ref, scope, required, optional);
				const api = plugin.setup(contexts.setup);
				if (isPromiseLike$1(api)) throw new InvalidPluginDefinitionError(`Plugin "${pluginId}" returned a Promise from synchronous setup.`, pluginId);
				if (!isPluginApi(api)) throw new InvalidPluginDefinitionError(`Plugin "${pluginId}" setup must return a non-null object or function API.`, pluginId);
				scope.commit();
				this.installed.set(pluginId, {
					plugin,
					refObject: plugin.ref,
					api,
					scope,
					lifecycleContext: contexts.lifecycle
				});
				this.installationOrder.push(pluginId);
				return {
					api,
					installedPlugin: plugin
				};
			} catch (error) {
				const cleanupErrors = scope.rollbackSync();
				releasePluginDefinitionLease(plugin, this);
				throw new PluginSetupError(pluginId, error, cleanupErrors);
			}
		}
		resolveCapabilities(plugin, visibleTransactions) {
			var _a, _b;
			const required = /* @__PURE__ */ new Map();
			const optional = /* @__PURE__ */ new Map();
			for (const requirement of (_a = plugin.manifest.requires) !== null && _a !== void 0 ? _a : []) {
				this.assertCapabilityPermission(plugin, requirement.token.id, visibleTransactions);
				required.set(requirement.token.id, {
					token: requirement.token,
					value: this.capabilityRegistry.requireDefinition(requirement, plugin.ref.id, visibleTransactions)
				});
			}
			for (const requirement of (_b = plugin.manifest.optional) !== null && _b !== void 0 ? _b : []) {
				this.assertCapabilityPermission(plugin, requirement.token.id, visibleTransactions);
				const value = this.capabilityRegistry.optionalDefinition(requirement, plugin.ref.id, visibleTransactions);
				optional.set(requirement.token.id, {
					token: requirement.token,
					value,
					status: value !== null ? "available" : this.capabilityRegistry.getProviderInfo(requirement.token.id) ? "incompatible" : "missing"
				});
			}
			return {
				required,
				optional
			};
		}
		assertCapabilityPermission(plugin, capabilityId, visibleTransactions) {
			var _a;
			const permission = this.capabilityRegistry.getRequiredPermission(capabilityId, visibleTransactions);
			if (!permission || ((_a = plugin.manifest.permissions) === null || _a === void 0 ? void 0 : _a.includes(permission))) return;
			throw new PluginPermissionError(plugin.ref.id, permission, capabilityId);
		}
		createContexts(plugin, scope, required, optional) {
			const pluginId = plugin.id;
			const state = this.stateStore.createScoped(pluginId, (disposable) => scope.add(disposable), (disposable) => scope.addFinalizer(disposable), () => scope.active);
			const capabilities = Object.freeze({
				require: (token) => {
					const resolved = required.get(token.id);
					if (!resolved || resolved.token !== token) throw new PluginCapabilityError({
						consumerPluginId: pluginId,
						capabilityId: token.id,
						requestedRange: "undeclared-required-capability",
						reason: "missing"
					});
					return resolved.value;
				},
				optional: (token) => {
					const resolved = optional.get(token.id);
					if (!resolved || resolved.token !== token) throw new PluginCapabilityError({
						consumerPluginId: pluginId,
						capabilityId: token.id,
						requestedRange: "undeclared-optional-capability",
						reason: "missing"
					});
					return resolved.value;
				},
				getOptionalStatus: (token) => {
					const resolved = optional.get(token.id);
					if (!resolved || resolved.token !== token) throw new PluginCapabilityError({
						consumerPluginId: pluginId,
						capabilityId: token.id,
						requestedRange: "undeclared-optional-capability",
						reason: "missing"
					});
					return resolved.status;
				}
			});
			const operations = Object.freeze({
				begin: (operationId) => {
					if (!this.canRunOperation(operationId)) throw this.operationRejectedByTool(operationId);
					return this.operationRegistry.begin(operationId, pluginId);
				},
				run: (operationId, args, task, options = {}) => this.canRunOperation(operationId) ? this.operationRegistry.run(operationId, pluginId, args, task, options) : Promise.reject(this.operationRejectedByTool(operationId)),
				get: (operationId) => this.operationRegistry.get(operationId),
				isActive: (operationId) => this.operationRegistry.isActive(operationId)
			});
			const tools = Object.freeze({
				enter: (toolId) => this.toolCoordinator.enter(toolId, pluginId),
				exit: (reason) => this.toolCoordinator.exit(reason),
				getActiveToolId: () => this.toolCoordinator.getActiveToolId(),
				canRunOperation: (operationId) => this.toolCoordinator.canRunOperation(operationId),
				subscribe: (...args) => this.toolCoordinator.subscribe(...args)
			});
			const events = Object.freeze({ emitCommitted: (eventName, payload) => this.eventBus.emitCommitted(eventName, payload) });
			const lifecycle = Object.freeze({
				plugin,
				pluginId,
				state,
				capabilities,
				operations,
				tools,
				events
			});
			const setupCapabilities = Object.freeze({
				...capabilities,
				provide: (token, implementation, options) => {
					var _a;
					scope.assertOpen();
					return scope.add(this.capabilityRegistry.providePending(token, implementation, pluginId, scope.transactionId, (_a = options === null || options === void 0 ? void 0 : options.version) !== null && _a !== void 0 ? _a : token.version, options === null || options === void 0 ? void 0 : options.requiredPermission));
				}
			});
			const setupOperations = Object.freeze({
				...operations,
				register: (definition) => {
					scope.assertOpen();
					return scope.add(this.operationRegistry.register(definition, pluginId));
				}
			});
			const setupTools = Object.freeze({
				...tools,
				register: (definition) => {
					scope.assertOpen();
					return scope.add(this.toolCoordinator.register(definition, pluginId));
				}
			});
			const setupEvents = Object.freeze({
				...events,
				on: (eventName, listener) => {
					scope.assertOpen();
					return scope.add(this.eventBus.on(eventName, listener));
				}
			});
			const disposables = Object.freeze({
				get active() {
					return scope.active;
				},
				add: (disposable) => {
					scope.assertOpen();
					return scope.add(disposable);
				}
			});
			return {
				setup: Object.freeze({
					plugin,
					pluginId,
					state,
					capabilities: setupCapabilities,
					operations: setupOperations,
					tools: setupTools,
					events: setupEvents,
					disposables
				}),
				lifecycle
			};
		}
		normalizePluginDefinition(plugin) {
			if (isCanonicalPluginDefinition(plugin)) return plugin;
			if (typeof plugin !== "object" || plugin === null) throw new InvalidPluginDefinitionError("Plugin definition must be an object.");
			if (!isPluginRef(plugin.ref)) throw new InvalidPluginDefinitionError("Plugin definition must use a PluginRef created by definePluginRef().");
			if (typeof plugin.setup !== "function") throw new InvalidPluginDefinitionError(`Plugin "${plugin.ref.id}" must define setup().`, plugin.ref.id);
			const manifest = validatePluginManifest(plugin.ref, "manifest" in plugin ? plugin.manifest : {
				id: plugin.ref.id,
				version: plugin.version,
				apiVersion: plugin.ref.apiVersion,
				engine: "*",
				...plugin.requires ? { requires: plugin.requires } : {},
				...plugin.optional ? { optional: plugin.optional } : {},
				...plugin.permissions ? { permissions: plugin.permissions } : {}
			});
			const normalized = Object.freeze({
				...plugin,
				ref: plugin.ref,
				manifest,
				...!("manifest" in plugin) ? {
					version: manifest.version,
					...manifest.requires ? { requires: manifest.requires } : {},
					...manifest.optional ? { optional: manifest.optional } : {},
					...manifest.permissions ? { permissions: manifest.permissions } : {}
				} : {}
			});
			return markCanonicalPluginDefinition(normalized, plugin);
		}
		getAsyncInstallationHost() {
			return this;
		}
		async performDispose() {
			const errors = await this.cleanupAll();
			this.hostState = "disposed";
			if (errors.length > 0) throw new PluginAggregateError("[ImageEditor] Plugin Kernel disposal completed with cleanup errors.", errors);
		}
		async cleanupAll() {
			const errors = [];
			try {
				await this.operationRegistry.suspend(new DOMException("Plugin Kernel disposal aborted active operations.", "AbortError"));
			} catch (error) {
				recordPluginCleanupError(errors, this.options.errorSink, error);
			}
			const traversal = createPluginCleanupTraversal(this.installationOrder, this.installed, this.toolCoordinator, this.operationRegistry, this.eventBus, this.capabilityRegistry, this.stateStore);
			for (const record of traversal.records) {
				if (!record.plugin.onDispose) continue;
				try {
					await runLifecycleHook(() => {
						var _a, _b;
						return (_b = (_a = record.plugin).onDispose) === null || _b === void 0 ? void 0 : _b.call(_a, record.lifecycleContext);
					});
				} catch (error) {
					const lifecycleError = new PluginLifecycleError(record.plugin.ref.id, "dispose", error);
					recordPluginCleanupError(errors, this.options.errorSink, lifecycleError);
				}
			}
			for (const record of traversal.records) {
				try {
					await record.scope.dispose();
				} catch (error) {
					recordPluginCleanupError(errors, this.options.errorSink, error);
				}
				releasePluginCleanupRecord(record, this);
			}
			clearInstalledPluginRecords(this.installed, this.installationOrder);
			for (const target of traversal.kernelTargets) try {
				await target.disposable.dispose();
			} catch (error) {
				recordPluginCleanupError(errors, this.options.errorSink, error);
			}
			return errors;
		}
		cleanupAllSync() {
			const errors = [];
			const traversal = createPluginCleanupTraversal(this.installationOrder, this.installed, this.toolCoordinator, this.operationRegistry, this.eventBus, this.capabilityRegistry, this.stateStore);
			for (const record of traversal.records) {
				if (!record.plugin.onDispose) continue;
				try {
					const result = record.plugin.onDispose(record.lifecycleContext);
					if (isPromiseLike$1(result)) {
						Promise.resolve(result).catch((error) => {
							reportErrorSafely(this.options.errorSink, error);
						});
						throw new PluginLifecycleError(record.plugin.ref.id, "dispose", /* @__PURE__ */ new Error("Synchronous plugin onDispose returned a Promise."));
					}
				} catch (error) {
					const lifecycleError = error instanceof PluginLifecycleError ? error : new PluginLifecycleError(record.plugin.ref.id, "dispose", error);
					recordPluginCleanupError(errors, this.options.errorSink, lifecycleError);
				}
			}
			for (const record of traversal.records) {
				try {
					record.scope.disposeSync();
				} catch (error) {
					recordPluginCleanupError(errors, this.options.errorSink, error);
				}
				releasePluginCleanupRecord(record, this);
			}
			clearInstalledPluginRecords(this.installed, this.installationOrder);
			for (const target of traversal.kernelTargets) try {
				target.disposeSync();
			} catch (error) {
				recordPluginCleanupError(errors, this.options.errorSink, error);
			}
			return Object.freeze(errors);
		}
		assertCanInstall() {
			this.assertUsable("install a plugin");
			if (this.hostState !== "created") throw new PluginKernelStateError("install a plugin", this.hostState);
		}
		canRunOperation(operationId) {
			var _a;
			const activeToolId = this.toolCoordinator.getActiveToolId();
			const operation = this.operationRegistry.get(operationId);
			if (activeToolId && ((_a = operation === null || operation === void 0 ? void 0 : operation.allowedDuringTool) === null || _a === void 0 ? void 0 : _a.includes(activeToolId))) return true;
			return this.toolCoordinator.canRunOperation(operationId);
		}
		operationRejectedByTool(operationId) {
			return new PluginKernelStateError(`run operation "${operationId}" while the active tool rejects it`, this.hostState);
		}
		assertLifecycleReady(operation) {
			this.assertUsable(operation);
			if (this.hostState !== "initialized") throw new PluginKernelStateError(operation, this.hostState);
		}
		assertUsable(operation) {
			if (this.hostState === "disposed" || this.hostState === "disposing") throw new PluginKernelDisposedError(operation);
		}
	};

// dist/esm/plugin-kernel/plugin-plan.js
	const pluginPlanDefinition = Symbol("image-editor.plugin-plan.definition");
	function isPluginPlan(value) {
		return typeof value === "object" && value !== null && pluginPlanDefinition in value && Array.isArray(value.plugins);
	}
	function assertPluginPlanItem(value, key) {
		if (isPluginPlan(value)) return;
		if (typeof value !== "object" || value === null || !("ref" in value) || !("setup" in value)) throw new InvalidPluginDefinitionError(`Plugin Plan entry "${key}" must be a Plugin or nested Plugin Plan.`);
	}
	function composePlugins(definitions) {
		if (typeof definitions !== "object" || definitions === null) throw new InvalidPluginDefinitionError("Plugin Plan definitions must be an object.");
		const entries = Object.entries(definitions);
		if (entries.length === 0) throw new InvalidPluginDefinitionError("Plugin Plan must contain at least one Plugin.");
		const plugins = [];
		for (const [key, value] of entries) {
			assertPluginPlanItem(value, key);
			if (isPluginPlan(value)) plugins.push(...value.plugins);
			else plugins.push(value);
		}
		const preservedDefinitions = Object.freeze({ ...definitions });
		return Object.freeze({
			plugins: Object.freeze(plugins),
			[pluginPlanDefinition]: preservedDefinitions
		});
	}
	function resolvePluginPlanApis(plan, resolveApi) {
		const result = Object.create(null);
		for (const [key, value] of Object.entries(plan[pluginPlanDefinition])) result[key] = isPluginPlan(value) ? resolvePluginPlanApis(value, resolveApi) : resolveApi(value);
		return Object.freeze(result);
	}

// dist/esm/utils/dom.js
	function forceReflow(element) {
		if (!element) return;
		element.offsetWidth;
	}

// dist/esm/image/layout-manager.js
	function selectLayoutStrategy(mode) {
		return mode;
	}
	const ZERO_SCROLLBAR_SIZE = Object.freeze({
		width: 0,
		height: 0
	});
	const scrollbarSizeCache = /* @__PURE__ */ new WeakMap();
	var ViewportCache = class {
		constructor() {
			Object.defineProperty(this, "lastVisible", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
		}
		measure(container, fallback, scrollbarSize) {
			var _a;
			if (!container) return fallback;
			const containerWidth = Math.floor(container.clientWidth);
			const containerHeight = Math.floor(container.clientHeight);
			if (containerWidth > 0 && containerHeight > 0) {
				this.lastVisible = measureContainerViewport(container, fallback, scrollbarSize);
				return this.lastVisible;
			}
			return (_a = this.lastVisible) !== null && _a !== void 0 ? _a : fallback;
		}
		peek() {
			return this.lastVisible;
		}
		clear() {
			this.lastVisible = null;
		}
	};
	const OVERFLOW_EPSILON = .5;
	function normalizeOverflowValue(value) {
		return typeof value === "string" ? value.trim().toLowerCase() : "";
	}
	function getContainerOverflowValues(container) {
		var _a, _b;
		const style = container.style;
		let computedOverflow = "";
		let computedOverflowX = "";
		let computedOverflowY = "";
		const view = (_b = (_a = container.ownerDocument) === null || _a === void 0 ? void 0 : _a.defaultView) !== null && _b !== void 0 ? _b : typeof window === "undefined" ? null : window;
		if (typeof (view === null || view === void 0 ? void 0 : view.getComputedStyle) === "function") {
			const computed = view.getComputedStyle(container);
			computedOverflow = computed.overflow;
			computedOverflowX = computed.overflowX;
			computedOverflowY = computed.overflowY;
		}
		const x = [
			normalizeOverflowValue(style === null || style === void 0 ? void 0 : style.overflow),
			normalizeOverflowValue(style === null || style === void 0 ? void 0 : style.overflowX),
			normalizeOverflowValue(computedOverflow),
			normalizeOverflowValue(computedOverflowX)
		];
		const y = [
			normalizeOverflowValue(style === null || style === void 0 ? void 0 : style.overflow),
			normalizeOverflowValue(style === null || style === void 0 ? void 0 : style.overflowY),
			normalizeOverflowValue(computedOverflow),
			normalizeOverflowValue(computedOverflowY)
		];
		return {
			x,
			y,
			all: [...x, ...y]
		};
	}
	function isAutoScrollableOverflow(value) {
		return value === "auto" || value === "overlay";
	}
	function measureScrollbarSize(ownerDocument) {
		var _a, _b, _c, _d, _e;
		const doc = ownerDocument !== null && ownerDocument !== void 0 ? ownerDocument : typeof document === "undefined" ? null : document;
		if (!(doc === null || doc === void 0 ? void 0 : doc.body)) return ZERO_SCROLLBAR_SIZE;
		const cached = scrollbarSizeCache.get(doc);
		const scale = ((_b = (_a = doc.defaultView) === null || _a === void 0 ? void 0 : _a.devicePixelRatio) !== null && _b !== void 0 ? _b : 1) * ((_e = (_d = (_c = doc.defaultView) === null || _c === void 0 ? void 0 : _c.visualViewport) === null || _d === void 0 ? void 0 : _d.scale) !== null && _e !== void 0 ? _e : 1);
		const now = Date.now();
		if (cached && cached.scale === scale && now < cached.expires) return cached.size;
		const probe = doc.createElement("div");
		probe.style.position = "absolute";
		probe.style.left = "-9999px";
		probe.style.top = "-9999px";
		probe.style.width = "100px";
		probe.style.height = "100px";
		probe.style.overflow = "scroll";
		probe.style.visibility = "hidden";
		probe.style.pointerEvents = "none";
		doc.body.appendChild(probe);
		const width = Math.max(0, probe.offsetWidth - probe.clientWidth);
		const height = Math.max(0, probe.offsetHeight - probe.clientHeight);
		probe.remove();
		const measured = Object.freeze({
			width,
			height
		});
		scrollbarSizeCache.set(doc, {
			size: measured,
			scale,
			expires: now + 1e3
		});
		return measured;
	}
	function normalizeScrollbarSize(scrollbarSize) {
		return {
			width: Math.max(0, Number(scrollbarSize === null || scrollbarSize === void 0 ? void 0 : scrollbarSize.width) || 0),
			height: Math.max(0, Number(scrollbarSize === null || scrollbarSize === void 0 ? void 0 : scrollbarSize.height) || 0)
		};
	}
	function measureContainerViewport(container, fallback, scrollbarSize) {
		if (!container) return fallback;
		const clientWidth = Math.floor(container.clientWidth || 0);
		const clientHeight = Math.floor(container.clientHeight || 0);
		if (clientWidth <= 0 || clientHeight <= 0) return fallback;
		const overflow = getContainerOverflowValues(container);
		if (overflow.all.includes("scroll")) return {
			width: clientWidth,
			height: clientHeight
		};
		const scrollbar = normalizeScrollbarSize(scrollbarSize);
		const canAutoScrollX = overflow.x.some(isAutoScrollableOverflow);
		const canAutoScrollY = overflow.y.some(isAutoScrollableOverflow);
		const scrollWidth = Math.ceil(container.scrollWidth || 0);
		const scrollHeight = Math.ceil(container.scrollHeight || 0);
		const hasHorizontalScrollbar = canAutoScrollX && scrollWidth > clientWidth + OVERFLOW_EPSILON;
		return {
			width: clientWidth + (canAutoScrollY && scrollHeight > clientHeight + OVERFLOW_EPSILON ? scrollbar.width : 0),
			height: clientHeight + (hasHorizontalScrollbar ? scrollbar.height : 0)
		};
	}
	function computeScrollableCanvasSize(contentWidth, contentHeight, viewport, scrollbarSize) {
		const viewportW = Math.max(1, viewport.width || 1);
		const viewportH = Math.max(1, viewport.height || 1);
		const scrollbar = normalizeScrollbarSize(scrollbarSize);
		let hasHorizontal = false;
		let hasVertical = false;
		for (let i = 0; i < 4; i += 1) {
			const effectiveW = Math.max(1, viewportW - (hasVertical ? scrollbar.width : 0));
			const effectiveH = Math.max(1, viewportH - (hasHorizontal ? scrollbar.height : 0));
			const nextHorizontal = contentWidth > effectiveW + OVERFLOW_EPSILON;
			const nextVertical = contentHeight > effectiveH + OVERFLOW_EPSILON;
			if (nextHorizontal === hasHorizontal && nextVertical === hasVertical) break;
			hasHorizontal = nextHorizontal;
			hasVertical = nextVertical;
		}
		const effectiveW = Math.max(1, viewportW - (hasVertical ? scrollbar.width : 0));
		const effectiveH = Math.max(1, viewportH - (hasHorizontal ? scrollbar.height : 0));
		return {
			width: hasHorizontal ? Math.ceil(contentWidth) : effectiveW,
			height: hasVertical ? Math.ceil(contentHeight) : effectiveH
		};
	}
	function computeFitLayout(imageWidth, imageHeight, optionsCanvasWidth, optionsCanvasHeight, containerSize) {
		const canvasWidth = Math.max(1, (containerSize.width || optionsCanvasWidth) - 1);
		const canvasHeight = Math.max(1, (containerSize.height || optionsCanvasHeight) - 1);
		const fitScale = Math.min(canvasWidth / imageWidth, canvasHeight / imageHeight, 1);
		return {
			canvasWidth,
			canvasHeight,
			imageScale: fitScale,
			imageLeft: 0,
			imageTop: 0,
			baseImageScale: fitScale
		};
	}
	function computeCoverLayout(imageWidth, imageHeight, optionsCanvasWidth, optionsCanvasHeight, containerSize, scrollbarSize) {
		const viewportW = containerSize.width || optionsCanvasWidth;
		const viewportH = containerSize.height || optionsCanvasHeight;
		const scrollbar = normalizeScrollbarSize(scrollbarSize);
		let hasHorizontal = false;
		let hasVertical = false;
		let coverScale = 1;
		let scaledW = imageWidth;
		let scaledH = imageHeight;
		for (let i = 0; i < 4; i += 1) {
			const effectiveW = Math.max(1, viewportW - (hasVertical ? scrollbar.width : 0));
			const effectiveH = Math.max(1, viewportH - (hasHorizontal ? scrollbar.height : 0));
			coverScale = Math.min(1, Math.max(effectiveW / imageWidth, effectiveH / imageHeight));
			scaledW = imageWidth * coverScale;
			scaledH = imageHeight * coverScale;
			const nextHasHorizontal = scaledW > effectiveW + OVERFLOW_EPSILON;
			const nextHasVertical = scaledH > effectiveH + OVERFLOW_EPSILON;
			if (nextHasHorizontal === hasHorizontal && nextHasVertical === hasVertical) break;
			hasHorizontal = nextHasHorizontal;
			hasVertical = nextHasVertical;
		}
		const canvasSize = computeScrollableCanvasSize(scaledW, scaledH, {
			width: viewportW,
			height: viewportH
		}, scrollbar);
		return {
			canvasWidth: canvasSize.width,
			canvasHeight: canvasSize.height,
			imageScale: coverScale,
			imageLeft: 0,
			imageTop: 0,
			baseImageScale: coverScale
		};
	}
	function computeExpandLayout(imageWidth, imageHeight, containerSize) {
		return {
			canvasWidth: Math.max(containerSize.width, Math.floor(imageWidth)),
			canvasHeight: Math.max(containerSize.height, Math.floor(imageHeight)),
			imageScale: 1,
			imageLeft: 0,
			imageTop: 0,
			baseImageScale: 1
		};
	}
	function applyCanvasDimensions(canvas, width, height, containerElement) {
		const integerWidth = Math.max(1, Math.round(Number(width) || 1));
		const integerHeight = Math.max(1, Math.round(Number(height) || 1));
		canvas.setDimensions({
			width: integerWidth,
			height: integerHeight
		});
		forceReflow(containerElement);
	}

// dist/esm/image/image-preprocessor.js
	function uint16(bytes, offset, littleEndian) {
		if (offset < 0 || offset + 2 > bytes.length) return null;
		return littleEndian ? bytes[offset] | bytes[offset + 1] << 8 : bytes[offset] << 8 | bytes[offset + 1];
	}
	function uint32(bytes, offset, littleEndian) {
		if (offset < 0 || offset + 4 > bytes.length) return null;
		if (littleEndian) return bytes[offset] + bytes[offset + 1] * 256 + bytes[offset + 2] * 65536 + bytes[offset + 3] * 16777216;
		return bytes[offset] * 16777216 + bytes[offset + 1] * 65536 + bytes[offset + 2] * 256 + bytes[offset + 3];
	}
	function matches(bytes, offset, values) {
		return values.every((value, index) => bytes[offset + index] === value);
	}
	function findJpegExifOrientationEntry(bytes) {
		if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) return null;
		let offset = 2;
		while (offset + 4 <= bytes.length) {
			while (offset < bytes.length && bytes[offset] === 255) offset += 1;
			if (offset >= bytes.length) break;
			const marker = bytes[offset++];
			if (marker === 218 || marker === 217) break;
			if (marker === 1 || marker >= 208 && marker <= 215) continue;
			const segmentLength = uint16(bytes, offset, false);
			if (segmentLength === null || segmentLength < 2 || offset + segmentLength > bytes.length) break;
			const segmentStart = offset + 2;
			const segmentEnd = offset + segmentLength;
			if (marker === 225 && segmentEnd - segmentStart >= 14 && matches(bytes, segmentStart, [
				69,
				120,
				105,
				102,
				0,
				0
			])) {
				const tiff = segmentStart + 6;
				const littleEndian = matches(bytes, tiff, [73, 73]);
				const bigEndian = matches(bytes, tiff, [77, 77]);
				if (!littleEndian && !bigEndian) return null;
				if (uint16(bytes, tiff + 2, littleEndian) !== 42) return null;
				const ifdOffset = uint32(bytes, tiff + 4, littleEndian);
				if (ifdOffset === null) return null;
				const directory = tiff + ifdOffset;
				const entryCount = uint16(bytes, directory, littleEndian);
				if (entryCount === null || entryCount > 4096) return null;
				for (let index = 0; index < entryCount; index += 1) {
					const entry = directory + 2 + index * 12;
					if (entry + 12 > segmentEnd) return null;
					if (uint16(bytes, entry, littleEndian) !== 274) continue;
					const type = uint16(bytes, entry + 2, littleEndian);
					const count = uint32(bytes, entry + 4, littleEndian);
					if (type !== 3 || count !== 1) return null;
					const value = uint16(bytes, entry + 8, littleEndian);
					return value !== null && value >= 1 && value <= 8 ? Object.freeze({
						offset: entry + 8,
						littleEndian,
						value
					}) : null;
				}
			}
			offset += segmentLength;
		}
		return null;
	}
	function readJpegExifOrientation(input) {
		var _a, _b;
		return (_b = (_a = findJpegExifOrientationEntry(input instanceof Uint8Array ? input : new Uint8Array(input))) === null || _a === void 0 ? void 0 : _a.value) !== null && _b !== void 0 ? _b : 1;
	}
	function dataUrlBytes(source, maximumBytes) {
		const comma = source.indexOf(",");
		if (comma < 0) throw new TypeError("[ImageEditor] Image Data URL is malformed.");
		const header = source.slice(0, comma).toLowerCase();
		const encoded = source.slice(comma + 1, maximumBytes === void 0 ? void 0 : comma + 1 + Math.ceil(maximumBytes / 3) * 4);
		if (!header.endsWith(";base64")) {
			const bytes = [];
			for (let index = 0; index < encoded.length; index += 1) if (encoded[index] === "%" && /^[\da-f]{2}$/iu.test(encoded.slice(index + 1, index + 3))) {
				bytes.push(Number.parseInt(encoded.slice(index + 1, index + 3), 16));
				index += 2;
			} else {
				const value = encoded.charCodeAt(index);
				if (value > 255) throw new TypeError("[ImageEditor] Image Data URL contains invalid bytes.");
				bytes.push(value);
			}
			return Uint8Array.from(bytes);
		}
		const compact = encoded.replace(/\s/gu, "");
		const buffer = globalThis.Buffer;
		if (buffer) return Uint8Array.from(buffer.from(compact, "base64"));
		if (typeof globalThis.atob !== "function") throw new TypeError("[ImageEditor] No base64 decoder is available.");
		const binary = globalThis.atob(compact);
		return Uint8Array.from(binary, (character) => character.charCodeAt(0));
	}
	function hasCompleteJpegMetadata(bytes) {
		let offset = 2;
		while (offset + 1 < bytes.length) {
			if (bytes[offset] !== 255) return false;
			while (bytes[offset] === 255) offset += 1;
			const marker = bytes[offset++];
			if (marker === 218 || marker === 217) return true;
			if (marker === 1 || marker >= 208 && marker <= 215) continue;
			const length = uint16(bytes, offset, false);
			if (length === null || length < 2) return false;
			offset += length;
		}
		return false;
	}
	function bytesDataUrl(bytes, mimeType) {
		const buffer = globalThis.Buffer;
		if (buffer) return `data:${mimeType};base64,${buffer.from(bytes).toString("base64")}`;
		if (typeof globalThis.btoa !== "function") throw new TypeError("[ImageEditor] No base64 encoder is available.");
		const chunks = [];
		for (let offset = 0; offset < bytes.length; offset += 32768) chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 32768)));
		return `data:${mimeType};base64,${globalThis.btoa(chunks.join(""))}`;
	}
	function neutralizeJpegOrientation(bytes) {
		const entry = findJpegExifOrientationEntry(bytes);
		if (!entry || entry.value === 1) return bytes;
		const normalized = bytes.slice();
		if (entry.littleEndian) {
			normalized[entry.offset] = 1;
			normalized[entry.offset + 1] = 0;
		} else {
			normalized[entry.offset] = 0;
			normalized[entry.offset + 1] = 1;
		}
		return normalized;
	}
	function abortReason(signal) {
		var _a;
		return (_a = signal.reason) !== null && _a !== void 0 ? _a : new DOMException("Image preprocessing was aborted.", "AbortError");
	}
	function orientedSize(width, height, orientation) {
		return orientation >= 5 ? Object.freeze({
			width: height,
			height: width
		}) : Object.freeze({
			width,
			height
		});
	}
	function targetSize(width, height, options) {
		if (!options.downsample) return Object.freeze({
			width,
			height,
			downsampled: false
		});
		const scale = Math.min(1, options.maxWidth / width, options.maxHeight / height);
		return Object.freeze({
			width: Math.max(1, Math.round(width * scale)),
			height: Math.max(1, Math.round(height * scale)),
			downsampled: scale < 1
		});
	}
	function outputMimeType(source, options) {
		if (options.format) return options.format;
		return options.preserveSourceFormat ? source : "image/jpeg";
	}
	function requiresImagePreprocessing(mimeType, width, height, options) {
		const needsExif = mimeType === "image/jpeg" && options.normalizeExifOrientation;
		const needsDownsample = options.downsample && (width > options.maxWidth || height > options.maxHeight);
		const requestedMimeType = outputMimeType(mimeType, options);
		const needsEncoding = options.format !== null || requestedMimeType !== mimeType;
		return needsExif || needsDownsample || needsEncoding;
	}
	async function decodeWithImageBitmap(bytes, mimeType, signal) {
		if (typeof globalThis.createImageBitmap !== "function") return null;
		signal.throwIfAborted();
		const copy = bytes.slice().buffer;
		let bitmap;
		try {
			bitmap = await globalThis.createImageBitmap(new Blob([copy], { type: mimeType }), { imageOrientation: "none" });
		} catch (error) {
			if (signal.aborted) throw abortReason(signal);
			return null;
		}
		if (signal.aborted) {
			bitmap.close();
			throw abortReason(signal);
		}
		return Object.freeze({
			image: bitmap,
			width: bitmap.width,
			height: bitmap.height,
			dispose: () => bitmap.close()
		});
	}
	function imageDimensions(image) {
		const candidate = image;
		return Object.freeze({
			width: Number(candidate.naturalWidth) || Number(candidate.width) || 0,
			height: Number(candidate.naturalHeight) || Number(candidate.height) || 0
		});
	}
	function decodeWithImage(source, ownerDocument, signal) {
		return new Promise((resolve, reject) => {
			const image = ownerDocument.createElement("img");
			let settled = false;
			const cleanup = () => {
				signal.removeEventListener("abort", abort);
				image.onload = null;
				image.onerror = null;
			};
			const finish = (task) => {
				if (settled) return;
				settled = true;
				cleanup();
				task();
			};
			const abort = () => {
				finish(() => {
					image.src = "";
					reject(abortReason(signal));
				});
			};
			image.onerror = () => finish(() => reject(/* @__PURE__ */ new TypeError("Image decode failed.")));
			image.onload = () => {
				finish(() => {
					const dimensions = imageDimensions(image);
					if (!(dimensions.width > 0) || !(dimensions.height > 0)) {
						reject(/* @__PURE__ */ new TypeError("Image decode produced invalid dimensions."));
						return;
					}
					resolve(Object.freeze({
						image,
						width: dimensions.width,
						height: dimensions.height,
						dispose: () => {
							image.src = "";
						}
					}));
				});
			};
			signal.addEventListener("abort", abort, { once: true });
			if (signal.aborted) abort();
			else image.src = source;
		});
	}
	function setOrientationTransform(context, orientation, rawWidth, rawHeight, targetWidth, targetHeight) {
		const oriented = orientedSize(rawWidth, rawHeight, orientation);
		const scaleX = targetWidth / oriented.width;
		const scaleY = targetHeight / oriented.height;
		const [a, b, c, d, e, f] = {
			1: [
				1,
				0,
				0,
				1,
				0,
				0
			],
			2: [
				-1,
				0,
				0,
				1,
				rawWidth,
				0
			],
			3: [
				-1,
				0,
				0,
				-1,
				rawWidth,
				rawHeight
			],
			4: [
				1,
				0,
				0,
				-1,
				0,
				rawHeight
			],
			5: [
				0,
				1,
				1,
				0,
				0,
				0
			],
			6: [
				0,
				1,
				-1,
				0,
				rawHeight,
				0
			],
			7: [
				0,
				-1,
				-1,
				0,
				rawHeight,
				rawWidth
			],
			8: [
				0,
				-1,
				1,
				0,
				0,
				rawWidth
			]
		}[orientation];
		context.setTransform(a * scaleX, b * scaleY, c * scaleX, d * scaleY, e * scaleX, f * scaleY);
	}
	async function preprocessImageDataUrl(request) {
		var _a;
		request.signal.throwIfAborted();
		const needsExif = request.mimeType === "image/jpeg" && request.options.normalizeExifOrientation;
		const requestedMimeType = outputMimeType(request.mimeType, request.options);
		const needsEncoding = request.options.format !== null || requestedMimeType !== request.mimeType;
		if (!requiresImagePreprocessing(request.mimeType, request.width, request.height, request.options)) return Object.freeze({
			source: request.source,
			mimeType: request.mimeType,
			width: request.width,
			height: request.height,
			sourceWidth: request.width,
			sourceHeight: request.height,
			orientation: 1,
			orientationNormalized: false,
			downsampled: false
		});
		let bytes = dataUrlBytes(request.source, needsExif ? 262144 : void 0);
		if (needsExif && !findJpegExifOrientationEntry(bytes) && !hasCompleteJpegMetadata(bytes)) bytes = dataUrlBytes(request.source);
		const orientation = needsExif ? readJpegExifOrientation(bytes) : 1;
		const oriented = orientedSize(request.width, request.height, orientation);
		const target = targetSize(oriented.width, oriented.height, request.options);
		const orientationNormalized = orientation !== 1 && request.options.normalizeExifOrientation;
		if (!orientationNormalized && !target.downsampled && !needsEncoding) return Object.freeze({
			source: request.source,
			mimeType: request.mimeType,
			width: request.width,
			height: request.height,
			sourceWidth: request.width,
			sourceHeight: request.height,
			orientation,
			orientationNormalized: false,
			downsampled: false
		});
		bytes = dataUrlBytes(request.source);
		const decodingBytes = orientationNormalized ? neutralizeJpegOrientation(bytes) : bytes;
		const decoded = (_a = await decodeWithImageBitmap(decodingBytes, request.mimeType, request.signal)) !== null && _a !== void 0 ? _a : await decodeWithImage(orientationNormalized ? bytesDataUrl(decodingBytes, request.mimeType) : request.source, request.ownerDocument, request.signal);
		const canvas = request.ownerDocument.createElement("canvas");
		try {
			request.signal.throwIfAborted();
			canvas.width = target.width;
			canvas.height = target.height;
			const context = canvas.getContext("2d");
			if (!context) throw new TypeError("[ImageEditor] Canvas 2D context is unavailable.");
			context.imageSmoothingEnabled = true;
			context.imageSmoothingQuality = "high";
			setOrientationTransform(context, orientation, decoded.width, decoded.height, target.width, target.height);
			context.drawImage(decoded.image, 0, 0, decoded.width, decoded.height);
			request.signal.throwIfAborted();
			const source = canvas.toDataURL(requestedMimeType, request.options.quality);
			const { mimeType } = inspectRasterOutput(source);
			return Object.freeze({
				source,
				mimeType,
				width: target.width,
				height: target.height,
				sourceWidth: request.width,
				sourceHeight: request.height,
				orientation,
				orientationNormalized,
				downsampled: target.downsampled
			});
		} finally {
			canvas.width = 0;
			canvas.height = 0;
			decoded.dispose();
		}
	}

// dist/esm/core-runtime/errors.js
	function severityFor(behavior) {
		if (behavior === "operation-cancelled") return "cancelled";
		if (behavior === "recoverable-object" || behavior === "recoverable-optional-capability" || behavior === "operation-conflict") return "recoverable";
		return "fatal";
	}
	function errorCode(value) {
		if (!value || typeof value !== "object" || !("code" in value)) return null;
		return typeof value.code === "string" ? value.code : null;
	}
	function classifyCoreError(error) {
		if (error instanceof CoreRuntimeError) return Object.freeze({
			behavior: error.behavior,
			severity: error.severity
		});
		if (error instanceof DOMException && error.name === "AbortError") return Object.freeze({
			behavior: "operation-cancelled",
			severity: "cancelled"
		});
		const code = errorCode(error);
		if (code === "OPTIONAL_CAPABILITY_INCOMPATIBLE") return Object.freeze({
			behavior: "recoverable-optional-capability",
			severity: "recoverable"
		});
		if (code === "OPERATION_CONFLICT") return Object.freeze({
			behavior: "operation-conflict",
			severity: "recoverable"
		});
		return Object.freeze({
			behavior: "fatal-participant",
			severity: "fatal"
		});
	}
	var CoreRuntimeError = class extends Error {
		constructor(message, options = {}) {
			var _a, _b;
			super(message);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "cause", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "behavior", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "severity", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.name = new.target.name;
			this.code = (_a = options.code) !== null && _a !== void 0 ? _a : "CORE_RUNTIME_ERROR";
			this.cause = options.cause;
			this.behavior = (_b = options.behavior) !== null && _b !== void 0 ? _b : "fatal-participant";
			this.severity = severityFor(this.behavior);
		}
	};
	var EditorAlreadyInitializedError = class extends CoreRuntimeError {
		constructor() {
			super("[ImageEditor] The editor is already initialized.", {
				code: "EDITOR_ALREADY_INITIALIZED",
				behavior: "lifecycle"
			});
		}
	};
	var EditorInitializationInProgressError = class extends CoreRuntimeError {
		constructor(operation = "initialize") {
			super(`[ImageEditor] Cannot ${operation} while initialization is in progress.`, {
				code: "EDITOR_INITIALIZATION_IN_PROGRESS",
				behavior: "lifecycle"
			});
		}
	};
	var EditorDisposingError = class extends CoreRuntimeError {
		constructor(operation) {
			super(`[ImageEditor] Cannot ${operation} while the editor is disposing.`, {
				code: "EDITOR_DISPOSING",
				behavior: "lifecycle"
			});
		}
	};
	var EditorDisposedError = class extends CoreRuntimeError {
		constructor(operation) {
			super(`[ImageEditor] Cannot ${operation} after the editor has been disposed.`, {
				code: "EDITOR_DISPOSED",
				behavior: "lifecycle"
			});
		}
	};
	var EditorFaultedError = class extends CoreRuntimeError {
		constructor(operation) {
			super(`[ImageEditor] Cannot ${operation} while the editor is faulted.`, {
				code: "EDITOR_FAULTED",
				behavior: "lifecycle"
			});
		}
	};
	var StateRegistrationError = class extends CoreRuntimeError {
		constructor(message, sliceId) {
			super(`[ImageEditor] ${message}`, { code: "STATE_REGISTRATION_ERROR" });
			Object.defineProperty(this, "sliceId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: sliceId
			});
		}
	};
	var StateCloneError = class extends CoreRuntimeError {
		constructor(message, cause) {
			super(`[ImageEditor] ${message}`, {
				code: "STATE_CLONE_ERROR",
				cause
			});
		}
	};
	var MementoCaptureError = class extends CoreRuntimeError {
		constructor(sliceId, cause) {
			super(`[ImageEditor] Failed to capture state slice "${sliceId}".`, {
				code: "MEMENTO_CAPTURE_ERROR",
				cause
			});
			Object.defineProperty(this, "sliceId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: sliceId
			});
		}
	};
	var MementoRestoreError = class extends CoreRuntimeError {
		constructor(sliceId, phase, cause, rollbackErrors = []) {
			super(`[ImageEditor] Failed to ${phase} state slice "${sliceId}"${rollbackErrors.length > 0 ? `; ${rollbackErrors.length} rollback error(s) followed` : ""}.`, {
				code: "MEMENTO_RESTORE_ERROR",
				cause,
				behavior: rollbackErrors.length > 0 ? "fatal-rollback" : "fatal-restore"
			});
			Object.defineProperty(this, "sliceId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: sliceId
			});
			Object.defineProperty(this, "phase", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: phase
			});
			Object.defineProperty(this, "rollbackErrors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: rollbackErrors
			});
		}
	};
	var SnapshotValidationError = class extends CoreRuntimeError {
		constructor(message, path = "$", cause, code = "SNAPSHOT_VALIDATION_ERROR") {
			super(`[ImageEditor] Invalid snapshot at ${path}: ${message}`, {
				code,
				cause,
				behavior: "snapshot-validation"
			});
			Object.defineProperty(this, "path", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: path
			});
		}
	};
	var SnapshotVersionUnsupportedError = class extends SnapshotValidationError {
		constructor(detectedVersion = "unversioned") {
			super(`snapshot version "${detectedVersion}" is unsupported; migrate it with "@bensitu/image-editor/migrate-v2" before loading.`, "$.version", void 0, "SNAPSHOT_VERSION_UNSUPPORTED");
			Object.defineProperty(this, "detectedVersion", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: detectedVersion
			});
			Object.defineProperty(this, "migrationEntry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "@bensitu/image-editor/migrate-v2"
			});
		}
	};
	var EmergencyResetError = class extends CoreRuntimeError {
		constructor(diagnostics, cause) {
			super(`[ImageEditor] Emergency reset failed with ${diagnostics.length} diagnostic(s); the editor was permanently disposed.`, {
				code: "EMERGENCY_RESET_ERROR",
				cause,
				behavior: "lifecycle"
			});
			Object.defineProperty(this, "diagnostics", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: diagnostics
			});
		}
	};
	var GeometryRegistrationError = class extends CoreRuntimeError {
		constructor(message, participantId) {
			super(`[ImageEditor] ${message}`, { code: "GEOMETRY_REGISTRATION_ERROR" });
			Object.defineProperty(this, "participantId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: participantId
			});
		}
	};
	var GeometryMutationError = class extends CoreRuntimeError {
		constructor(mutationId, message, cause, rollbackErrors = []) {
			super(`[ImageEditor] Geometry mutation "${mutationId}" failed: ${message}`, {
				code: "GEOMETRY_MUTATION_ERROR",
				cause
			});
			Object.defineProperty(this, "mutationId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mutationId
			});
			Object.defineProperty(this, "rollbackErrors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: rollbackErrors
			});
		}
	};
	var GeometryRecoverableObjectError = class extends CoreRuntimeError {
		constructor(message, objectIdentity, objectKind, cause) {
			super(`[ImageEditor] Recoverable overlay geometry failure: ${message}`, {
				code: "GEOMETRY_RECOVERABLE_OBJECT_ERROR",
				cause,
				behavior: "recoverable-object"
			});
			Object.defineProperty(this, "objectIdentity", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: objectIdentity
			});
			Object.defineProperty(this, "objectKind", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: objectKind
			});
		}
	};
	var GeometryUnrecoverableError = class extends CoreRuntimeError {
		constructor(mutationId, cause, errors) {
			super(`[ImageEditor] Geometry mutation "${mutationId}" could not restore its pre-operation state.`, {
				code: "GEOMETRY_UNRECOVERABLE_ERROR",
				cause,
				behavior: "fatal-restore"
			});
			Object.defineProperty(this, "mutationId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mutationId
			});
			Object.defineProperty(this, "errors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: errors
			});
		}
	};
	var DocumentMutationRegistrationError = class extends CoreRuntimeError {
		constructor(message, transactionId) {
			super(`[ImageEditor] ${message}`, { code: "DOCUMENT_MUTATION_REGISTRATION_ERROR" });
			Object.defineProperty(this, "transactionId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: transactionId
			});
		}
	};
	var DocumentMutationError = class extends CoreRuntimeError {
		constructor(transactionId, message, cause, rollbackErrors = [], code = "DOCUMENT_MUTATION_ERROR", behavior = rollbackErrors.length > 0 ? "fatal-rollback" : "fatal-participant") {
			super(`[ImageEditor] Document mutation "${transactionId}" failed: ${message}`, {
				code,
				cause,
				behavior
			});
			Object.defineProperty(this, "transactionId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: transactionId
			});
			Object.defineProperty(this, "rollbackErrors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: rollbackErrors
			});
		}
	};
	var DocumentMutationInvariantError = class extends DocumentMutationError {
		constructor(transactionId, cause) {
			super(transactionId, cause instanceof Error ? cause.message : "invariant validation failed.", cause, [], "DOCUMENT_MUTATION_INVARIANT_ERROR", "fatal-invariant");
		}
	};
	var DocumentMutationUnrecoverableError = class extends DocumentMutationError {
		constructor(transactionId, cause, rollbackErrors) {
			super(transactionId, "the pre-operation state could not be restored.", cause, rollbackErrors, "DOCUMENT_MUTATION_UNRECOVERABLE_ERROR", "fatal-restore");
		}
	};

// dist/esm/utils/safe-object-key.js
	function isUnsafeObjectKey(key) {
		return key === "__proto__" || key === "constructor" || key === "prototype";
	}

// dist/esm/fabric/safe-fabric-serialization.js
	const SAFE_NESTED_FABRIC_TYPES = /* @__PURE__ */ new Set([
		"linear",
		"pattern",
		"radial",
		"shadow"
	]);
	const RESOURCE_KEYS = /* @__PURE__ */ new Set([
		"href",
		"source",
		"src",
		"url"
	]);
	const DATA_IMAGE_PATTERN = /^data:image\/(?:jpeg|png|webp);base64,[a-z\d+/]+={0,2}$/iu;
	const COMMON_ROOT_PROPERTIES = /* @__PURE__ */ new Set([
		"angle",
		"backgroundColor",
		"fill",
		"fillRule",
		"flipX",
		"flipY",
		"globalCompositeOperation",
		"height",
		"left",
		"opacity",
		"originX",
		"originY",
		"paintFirst",
		"scaleX",
		"scaleY",
		"shadow",
		"skewX",
		"skewY",
		"stroke",
		"strokeDashArray",
		"strokeDashOffset",
		"strokeLineCap",
		"strokeLineJoin",
		"strokeMiterLimit",
		"strokeUniform",
		"strokeWidth",
		"top",
		"type",
		"version",
		"visible",
		"width"
	]);
	const MASK_INTERACTION_PROPERTIES = /* @__PURE__ */ new Set([
		"borderColor",
		"cornerColor",
		"cornerSize",
		"evented",
		"hasControls",
		"lockRotation",
		"selectable",
		"transparentCorners"
	]);
	const ROOT_TYPE_PROPERTIES = Object.freeze({
		image: /* @__PURE__ */ new Set([
			"src",
			"crossOrigin",
			"cropX",
			"cropY",
			"filters",
			"resizeFilter",
			"minimumScaleTrigger",
			"imageSmoothing",
			"editorObjectKind"
		]),
		rect: /* @__PURE__ */ new Set(["rx", "ry"]),
		circle: /* @__PURE__ */ new Set([
			"counterClockwise",
			"endAngle",
			"radius",
			"startAngle"
		]),
		ellipse: /* @__PURE__ */ new Set(["rx", "ry"]),
		line: /* @__PURE__ */ new Set([
			"x1",
			"x2",
			"y1",
			"y2"
		]),
		path: /* @__PURE__ */ new Set(["path"]),
		polygon: /* @__PURE__ */ new Set(["points"]),
		polyline: /* @__PURE__ */ new Set(["points"]),
		textbox: /* @__PURE__ */ new Set([
			"charSpacing",
			"direction",
			"editable",
			"fontFamily",
			"fontSize",
			"fontStyle",
			"fontWeight",
			"lineHeight",
			"linethrough",
			"minWidth",
			"overline",
			"path",
			"pathAlign",
			"pathSide",
			"pathStartOffset",
			"splitByGrapheme",
			"styles",
			"text",
			"textAlign",
			"textBackgroundColor",
			"textDecorationThickness",
			"underline"
		])
	});
	function isPlainRecord$8(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function isSafeSerializedFabricObject(value, options) {
		var _a, _b, _c;
		if (!isPlainRecord$8(value)) return false;
		const rootTypeDescriptor = Object.getOwnPropertyDescriptor(value, "type");
		const rootType = rootTypeDescriptor && "value" in rootTypeDescriptor ? rootTypeDescriptor.value : void 0;
		if (typeof rootType !== "string" || !options.rootTypes.some((type) => type.toLowerCase() === rootType.toLowerCase())) return false;
		const maxDepth = (_a = options.maxDepth) !== null && _a !== void 0 ? _a : 24;
		const maxNodes = (_b = options.maxNodes) !== null && _b !== void 0 ? _b : 2e4;
		const maxArrayLength = (_c = options.maxArrayLength) !== null && _c !== void 0 ? _c : 65536;
		const ancestors = /* @__PURE__ */ new WeakSet();
		let nodes = 0;
		const inspect = (entry, depth, root, propertyName) => {
			var _a, _b;
			if (entry === null || entry === void 0 || typeof entry === "string" || typeof entry === "boolean") {
				if (typeof entry === "string" && propertyName && (RESOURCE_KEYS.has(propertyName.toLowerCase()) || propertyName.toLowerCase().endsWith("url"))) return DATA_IMAGE_PATTERN.test(entry);
				return true;
			}
			if (typeof entry === "number") return Number.isFinite(entry);
			if (typeof entry !== "object" || depth > maxDepth || ancestors.has(entry)) return false;
			nodes += 1;
			if (nodes > maxNodes) return false;
			if (Array.isArray(entry)) {
				if (entry.length > maxArrayLength) return false;
				ancestors.add(entry);
				if (Object.getOwnPropertySymbols(entry).some((key) => {
					var _a;
					return ((_a = Object.getOwnPropertyDescriptor(entry, key)) === null || _a === void 0 ? void 0 : _a.enumerable) === true;
				})) return false;
				if (Object.keys(entry).some((key) => !/^(?:0|[1-9]\d*)$/u.test(key) || Number(key) >= entry.length)) return false;
				for (let index = 0; index < entry.length; index += 1) {
					const descriptor = Object.getOwnPropertyDescriptor(entry, String(index));
					if (!descriptor || !("value" in descriptor)) return false;
					if (!inspect(descriptor.value, depth + 1, false)) return false;
				}
				ancestors.delete(entry);
				return true;
			}
			if (!isPlainRecord$8(entry)) return false;
			const typeDescriptor = Object.getOwnPropertyDescriptor(entry, "type");
			const entryType = typeDescriptor && "value" in typeDescriptor ? typeDescriptor.value : void 0;
			if (!root && typeof entryType === "string") {
				const nestedType = entryType.toLowerCase();
				if (!SAFE_NESTED_FABRIC_TYPES.has(nestedType)) return false;
			}
			if (Object.getOwnPropertySymbols(entry).some((key) => {
				var _a;
				return ((_a = Object.getOwnPropertyDescriptor(entry, key)) === null || _a === void 0 ? void 0 : _a.enumerable) === true;
			})) return false;
			ancestors.add(entry);
			for (const key of Object.keys(entry)) {
				if (isUnsafeObjectKey(key)) return false;
				if (root && !COMMON_ROOT_PROPERTIES.has(key) && !MASK_INTERACTION_PROPERTIES.has(key) && !((_a = options.additionalRootProperties) === null || _a === void 0 ? void 0 : _a.includes(key)) && !((_b = ROOT_TYPE_PROPERTIES[rootType.toLowerCase()]) === null || _b === void 0 ? void 0 : _b.has(key))) return false;
				const descriptor = Object.getOwnPropertyDescriptor(entry, key);
				if (!descriptor || !("value" in descriptor)) return false;
				if (key === "clipPath" && descriptor.value !== null && descriptor.value !== void 0) return false;
				if (key === "resizeFilter" && descriptor.value !== null && descriptor.value !== void 0) return false;
				if (key === "filters" && (!Array.isArray(descriptor.value) || descriptor.value.length > 0)) return false;
				if (!inspect(descriptor.value, depth + 1, false, key)) return false;
			}
			ancestors.delete(entry);
			return true;
		};
		if (!inspect(value, 0, true)) return false;
		if (rootType.toLowerCase() === "path" && !Array.isArray(value.path)) return false;
		if (rootType.toLowerCase() === "textbox" && value.path !== null && value.path !== void 0) return false;
		return true;
	}

// dist/esm/utils/image-budget.js
	function resolveRasterAllocation(width, height, multiplier = 1) {
		if (!Number.isFinite(width) || !Number.isFinite(height) || !Number.isFinite(multiplier) || width <= 0 || height <= 0 || multiplier <= 0) return null;
		const allocationWidth = Math.ceil(width * multiplier);
		const allocationHeight = Math.ceil(height * multiplier);
		if (!Number.isSafeInteger(allocationWidth) || !Number.isSafeInteger(allocationHeight) || allocationWidth <= 0 || allocationHeight <= 0) return null;
		const pixels = allocationWidth * allocationHeight;
		if (!Number.isSafeInteger(pixels)) return null;
		return Object.freeze({
			width: allocationWidth,
			height: allocationHeight,
			pixels
		});
	}
	function isRasterAllocationWithinBudget(width, height, budget, multiplier = 1) {
		const allocation = resolveRasterAllocation(width, height, multiplier);
		return allocation !== null && Number.isSafeInteger(budget.maxDimension) && Number.isSafeInteger(budget.maxPixels) && budget.maxDimension > 0 && budget.maxPixels > 0 && allocation.width <= budget.maxDimension && allocation.height <= budget.maxDimension && allocation.width <= Math.floor(budget.maxPixels / allocation.height);
	}
	function isPixelAreaWithinBudget(width, height, maxPixels) {
		return Number.isSafeInteger(width) && Number.isSafeInteger(height) && Number.isSafeInteger(maxPixels) && width > 0 && height > 0 && maxPixels > 0 && width <= Math.floor(maxPixels / height);
	}

// dist/esm/core-runtime/core-state-adapter.js
	const DEFAULT_SECURITY_LIMITS = Object.freeze({
		maxDecodedPixels: 5e7,
		maxImageDimension: 32768,
		decodeTimeoutMs: 15e3
	});
	function isRecord$10(value) {
		return typeof value === "object" && value !== null && !Array.isArray(value);
	}
	function isPositiveSafeInteger(value) {
		return typeof value === "number" && Number.isSafeInteger(value) && value > 0;
	}
	function isImageMimeType$1(value) {
		return value === "image/jpeg" || value === "image/png" || value === "image/webp";
	}
	function isBaseImage(object) {
		return object.editorObjectKind === "baseImage";
	}
	function disposeReplacedBaseImage(previous, replacement, operation) {
		if (!previous || previous === replacement) return;
		try {
			previous.dispose();
		} catch (cause) {
			throw new CoreRuntimeError(`[ImageEditor] Replaced base image cleanup failed during ${operation}.`, {
				code: "BASE_IMAGE_DISPOSAL_ERROR",
				cause
			});
		}
	}
	function disposeRejectedBaseImages(canvas, retainedImage, cause) {
		const cleanupErrors = [];
		let objects = [];
		try {
			objects = canvas.getObjects();
		} catch (error) {
			cleanupErrors.push(error);
		}
		const visited = /* @__PURE__ */ new Set();
		for (const object of objects) {
			if (!isBaseImage(object) || object === retainedImage || visited.has(object)) continue;
			visited.add(object);
			try {
				disposeReplacedBaseImage(object, null, "failed state restore");
			} catch (error) {
				cleanupErrors.push(error);
			}
		}
		if (cleanupErrors.length > 0) throw new CoreRuntimeError("[ImageEditor] State restore failed and rejected base image cleanup also failed.", { cause: Object.freeze([cause, ...cleanupErrors]) });
	}
	var CanvasCoreStateAdapter = class {
		constructor(access, properties, transientObjects, externalObjects, securityLimits = DEFAULT_SECURITY_LIMITS) {
			Object.defineProperty(this, "access", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: access
			});
			Object.defineProperty(this, "properties", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: properties
			});
			Object.defineProperty(this, "transientObjects", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: transientObjects
			});
			Object.defineProperty(this, "externalObjects", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: externalObjects
			});
			Object.defineProperty(this, "securityLimits", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: securityLimits
			});
		}
		capture(context) {
			const canvas = this.access.getCanvas();
			if (!canvas) return {
				initialized: false,
				canvasWidth: 0,
				canvasHeight: 0,
				canvas: null,
				imageMimeType: null,
				baseImageScale: 1,
				geometryRevision: this.access.getGeometryRevision()
			};
			const serializedValue = canvas.toJSON(this.properties.listKeys());
			if (!isRecord$10(serializedValue)) throw new SnapshotValidationError("Fabric canvas serialization must be an object.");
			const serialized = { ...serializedValue };
			const serializedObjects = Array.isArray(serialized.objects) ? serialized.objects : [];
			const liveObjects = canvas.getObjects().filter((object) => !object.excludeFromExport);
			if (serializedObjects.length !== liveObjects.length) throw new SnapshotValidationError("Canvas serialization object count is inconsistent.");
			const propertyKeys = this.properties.listKeys();
			for (let index = 0; index < serializedObjects.length; index += 1) {
				const serializedObject = serializedObjects[index];
				const liveObject = liveObjects[index];
				if (!isRecord$10(serializedObject) || !liveObject) continue;
				const liveRecord = liveObject;
				for (const key of propertyKeys) if (liveRecord[key] !== void 0) serializedObject[key] = liveRecord[key];
			}
			serialized.objects = serializedObjects.filter((entry, index) => {
				const liveObject = liveObjects[index];
				if (!entry || !liveObject || this.transientObjects.isTransient(liveObject) || this.externalObjects.isTransient(liveObject)) return false;
				if (context.mode === "snapshot") return isBaseImage(liveObject);
				return true;
			});
			return {
				initialized: true,
				canvasWidth: canvas.getWidth(),
				canvasHeight: canvas.getHeight(),
				canvas: serialized,
				imageMimeType: this.access.getImageMimeType(),
				baseImageScale: this.access.getBaseImageScale(),
				geometryRevision: this.access.getGeometryRevision()
			};
		}
		async restore(state, context) {
			var _a, _b, _c;
			if (this.access.isDisposed()) throw new Error("Cannot restore Core state after disposal.");
			const validated = this.validateState(state, context.mode === "public-snapshot");
			if (!validated.valid) throw new SnapshotValidationError(validated.message, validated.path);
			const next = validated.value;
			if (context.signal.aborted) throw (_a = context.signal.reason) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Error("State restore aborted.");
			const previousBaseImage = this.access.getBaseImage();
			if (!next.initialized) {
				const canvas = this.access.getCanvas();
				canvas === null || canvas === void 0 || canvas.clear();
				this.access.setBaseImage(null);
				this.access.setImageMimeType(null);
				this.access.setBaseImageScale(1);
				this.access.setGeometryRevision(next.geometryRevision);
				disposeReplacedBaseImage(previousBaseImage, null, "state restore");
				return;
			}
			const canvas = this.access.getCanvas();
			if (!canvas) throw new Error("Core Canvas must be initialized before state restore.");
			this.access.setCanvasSize(next.canvasWidth, next.canvasHeight);
			if (!next.canvas) throw new Error("Initialized Core state requires Canvas JSON.");
			const controller = new AbortController();
			const abort = () => controller.abort(context.signal.reason);
			context.signal.addEventListener("abort", abort, { once: true });
			if (context.signal.aborted) abort();
			const timeout = setTimeout(() => {
				controller.abort(new SnapshotValidationError(`Canvas decode timed out after ${this.securityLimits.decodeTimeoutMs}ms.`, "$.core.canvas"));
			}, this.securityLimits.decodeTimeoutMs);
			try {
				try {
					await canvas.loadFromJSON(next.canvas, void 0, { signal: controller.signal });
				} catch (error) {
					if (controller.signal.aborted && controller.signal.reason) throw controller.signal.reason;
					throw error;
				} finally {
					clearTimeout(timeout);
					context.signal.removeEventListener("abort", abort);
				}
				if (context.signal.aborted) throw (_b = context.signal.reason) !== null && _b !== void 0 ? _b : /* @__PURE__ */ new Error("State restore aborted.");
				const baseImages = canvas.getObjects().filter(isBaseImage);
				if (baseImages.length > 1) throw new Error("Restored Core state contains multiple base images.");
				const baseImage = (_c = baseImages[0]) !== null && _c !== void 0 ? _c : null;
				if (baseImage) {
					baseImage.set({
						selectable: false,
						evented: false
					});
					baseImage.setCoords();
					canvas.sendObjectToBack(baseImage);
				}
				this.access.setBaseImage(baseImage);
				this.access.setImageMimeType(next.imageMimeType);
				this.access.setBaseImageScale(next.baseImageScale);
				this.access.setGeometryRevision(next.geometryRevision);
				disposeReplacedBaseImage(previousBaseImage, baseImage, "state restore");
			} catch (error) {
				if (this.access.getBaseImage() === previousBaseImage) disposeRejectedBaseImages(canvas, previousBaseImage, error);
				throw error;
			}
		}
		validateSnapshot(value) {
			return this.validateState(value, true);
		}
		validateState(value, publicInput) {
			if (!isRecord$10(value)) return {
				valid: false,
				message: "Core state must be an object."
			};
			if (typeof value.initialized !== "boolean") return {
				valid: false,
				message: "initialized must be boolean.",
				path: "$.core.initialized"
			};
			if (!Number.isSafeInteger(value.geometryRevision) || Number(value.geometryRevision) < 0) return {
				valid: false,
				message: "geometryRevision must be a non-negative integer.",
				path: "$.core:geometryRevision"
			};
			if (!value.initialized) return {
				valid: true,
				value: {
					initialized: false,
					canvasWidth: 0,
					canvasHeight: 0,
					canvas: null,
					imageMimeType: null,
					baseImageScale: 1,
					geometryRevision: Number(value.geometryRevision)
				}
			};
			if (!isPositiveSafeInteger(value.canvasWidth) || !isPositiveSafeInteger(value.canvasHeight)) return {
				valid: false,
				message: "Canvas dimensions must be positive safe integers.",
				path: "$.core.canvasWidth"
			};
			if (!isRasterAllocationWithinBudget(value.canvasWidth, value.canvasHeight, {
				maxDimension: this.securityLimits.maxImageDimension,
				maxPixels: this.securityLimits.maxDecodedPixels
			})) return {
				valid: false,
				message: "Canvas dimensions exceed the configured Snapshot budget.",
				path: "$.core.canvasWidth"
			};
			if (!isRecord$10(value.canvas)) return {
				valid: false,
				message: "canvas must be an object.",
				path: "$.core.canvas"
			};
			if (publicInput) {
				if (Object.keys(value.canvas).some((key) => ![
					"version",
					"objects",
					"background",
					"width",
					"height"
				].includes(key)) || value.canvas.background !== void 0 && typeof value.canvas.background !== "string") return {
					valid: false,
					message: "Unsupported Canvas property.",
					path: "$.core.canvas"
				};
				const objects = value.canvas.objects;
				if (!Array.isArray(objects)) return {
					valid: false,
					message: "Canvas objects must be an array.",
					path: "$.core.canvas.objects"
				};
				for (let index = 0; index < objects.length; index += 1) {
					const object = objects[index];
					if (!isRecord$10(object)) return {
						valid: false,
						message: "Canvas object must be a record.",
						path: `$.core.canvas.objects.${index}`
					};
					if (object.type !== "Image") return {
						valid: false,
						message: `unknown Fabric class "${String(object.type)}".`,
						path: `$.core.canvas.objects.${index}.type`
					};
					if (object.editorObjectKind !== "baseImage") return {
						valid: false,
						message: "persistent Canvas objects require an installed Object Codec.",
						path: `$.core.canvas.objects.${index}.editorObjectKind`
					};
					if ("filters" in object && (!Array.isArray(object.filters) || object.filters.length > 0)) return {
						valid: false,
						message: "Base Image Fabric filters are not accepted in public Snapshots.",
						path: `$.core.canvas.objects.${index}.filters`
					};
					if (!isSafeSerializedFabricObject(object, {
						rootTypes: ["image"],
						additionalRootProperties: this.properties.listKeys()
					})) return {
						valid: false,
						message: "Base image contains unsupported Fabric properties.",
						path: `$.core.canvas.objects.${index}`
					};
				}
				if (objects.length > 1) return {
					valid: false,
					message: "Public Core Snapshot may contain at most one base image.",
					path: "$.core.canvas.objects"
				};
			}
			if (value.imageMimeType !== null && value.imageMimeType !== void 0 && !isImageMimeType$1(value.imageMimeType)) return {
				valid: false,
				message: "imageMimeType is unsupported.",
				path: "$.core.imageMimeType"
			};
			if (typeof value.baseImageScale !== "number" || !Number.isFinite(value.baseImageScale) || value.baseImageScale <= 0) return {
				valid: false,
				message: "baseImageScale must be positive and finite.",
				path: "$.core.baseImageScale"
			};
			return {
				valid: true,
				value: {
					initialized: true,
					canvasWidth: value.canvasWidth,
					canvasHeight: value.canvasHeight,
					canvas: value.canvas,
					imageMimeType: isImageMimeType$1(value.imageMimeType) ? value.imageMimeType : null,
					baseImageScale: value.baseImageScale,
					geometryRevision: Number(value.geometryRevision)
				}
			};
		}
	};

// dist/esm/core-runtime/export-contributor-registry.js
	var ExportContributorRegistry = class {
		constructor() {
			Object.defineProperty(this, "contributors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "registrationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(owner, contributor) {
			this.assertActive("register an export contributor");
			if (!isRuntimeIdentifier(owner)) throw new CoreRuntimeError("[ImageEditor] Invalid Export contributor owner Runtime ID.");
			if (!isRuntimeIdentifier(contributor.id)) throw new CoreRuntimeError("[ImageEditor] Invalid Export contributor Runtime ID.");
			if (!Number.isFinite(contributor.order)) throw new CoreRuntimeError(`[ImageEditor] Export contributor "${contributor.id}" must use a finite order.`);
			const existing = this.contributors.get(contributor.id);
			if (existing) throw new CoreRuntimeError(`[ImageEditor] Export contributor "${contributor.id}" is already registered by "${existing.owner}".`);
			const record = {
				owner,
				contributor: Object.freeze({ ...contributor }),
				registrationOrder: this.registrationSequence++
			};
			this.contributors.set(contributor.id, record);
			return createDisposable(() => {
				if (this.contributors.get(contributor.id) === record) this.contributors.delete(contributor.id);
			});
		}
		async render(context) {
			this.assertActive("render export contributors");
			const records = [...this.contributors.values()].sort((left, right) => left.contributor.order - right.contributor.order || left.registrationOrder - right.registrationOrder);
			for (const record of records) {
				let enabled;
				try {
					enabled = record.contributor.isEnabled(context.options);
				} catch (error) {
					throw new CoreRuntimeError(`[ImageEditor] Export contributor "${record.contributor.id}" enablement failed.`, {
						code: "EXPORT_CONTRIBUTOR_ERROR",
						cause: error
					});
				}
				if (!enabled) continue;
				try {
					await record.contributor.render(context);
				} catch (error) {
					throw new CoreRuntimeError(`[ImageEditor] Export contributor "${record.contributor.id}" render failed.`, {
						code: "EXPORT_CONTRIBUTOR_ERROR",
						cause: error
					});
				}
			}
		}
		dispose() {
			if (this.disposed) return;
			this.contributors.clear();
			this.disposed = true;
		}
		assertActive(operation) {
			if (this.disposed) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/core-runtime/geometry/affine-matrix.js
	const IDENTITY_AFFINE_MATRIX = Object.freeze([
		1,
		0,
		0,
		1,
		0,
		0
	]);
	const AFFINE_EPSILON = 1e-10;
	function isFiniteAffineMatrix(value) {
		return Array.isArray(value) && value.length === 6 && value.every((entry) => typeof entry === "number" && Number.isFinite(entry));
	}
	function affineDeterminant(matrix) {
		return matrix[0] * matrix[3] - matrix[1] * matrix[2];
	}
	function hasAffineReflection(matrix) {
		return affineDeterminant(matrix) < 0;
	}
	function multiplyAffine(left, right) {
		const [a1, b1, c1, d1, e1, f1] = left;
		const [a2, b2, c2, d2, e2, f2] = right;
		return Object.freeze([
			a1 * a2 + c1 * b2,
			b1 * a2 + d1 * b2,
			a1 * c2 + c1 * d2,
			b1 * c2 + d1 * d2,
			a1 * e2 + c1 * f2 + e1,
			b1 * e2 + d1 * f2 + f1
		]);
	}
	function invertAffine(matrix, epsilon = AFFINE_EPSILON) {
		const [a, b, c, d, e, f] = matrix;
		const determinant = affineDeterminant(matrix);
		if (!Number.isFinite(determinant) || Math.abs(determinant) <= epsilon) throw new GeometryMutationError("affine", "matrix is singular and cannot be inverted.");
		return Object.freeze([
			d / determinant,
			-b / determinant,
			-c / determinant,
			a / determinant,
			(c * f - d * e) / determinant,
			(b * e - a * f) / determinant
		]);
	}
	function applyAffineToPoint(matrix, point) {
		return Object.freeze({
			x: matrix[0] * point.x + matrix[2] * point.y + matrix[4],
			y: matrix[1] * point.x + matrix[3] * point.y + matrix[5]
		});
	}
	function sanitizeAffineMatrix(matrix, epsilon = AFFINE_EPSILON) {
		return Object.freeze(matrix.map((entry) => Math.abs(entry) <= epsilon ? 0 : entry));
	}
	function computeAffineDelta(before, after) {
		return sanitizeAffineMatrix(multiplyAffine(after, invertAffine(before)));
	}

// dist/esm/utils/internal-operation-conflict-domains.js
	const DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS = Object.freeze([
		"document",
		"base-image",
		"geometry",
		"raster",
		"overlay",
		"state"
	]);
	const GEOMETRY_MUTATION_CONFLICT_DOMAINS = Object.freeze([
		"document",
		"base-image",
		"geometry",
		"overlay",
		"state"
	]);
	const PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS = Object.freeze([
		"document",
		"overlay",
		"selection",
		"state"
	]);
	const OVERLAY_AUTHORING_SESSION_CONFLICT_DOMAINS = Object.freeze([
		"overlay",
		"selection",
		"state"
	]);

// dist/esm/core-runtime/state/clone-state-value.js
	function isObject$1(value) {
		return typeof value === "object" && value !== null;
	}
	function assertSafeStateValue(value, seen = /* @__PURE__ */ new WeakSet(), path = "$") {
		var _a;
		if (!isObject$1(value) || seen.has(value)) return;
		seen.add(value);
		if (value instanceof Map) {
			for (const [key, entry] of value) {
				assertSafeStateValue(key, seen, `${path}.<map-key>`);
				assertSafeStateValue(entry, seen, `${path}.<map-value>`);
			}
			return;
		}
		if (value instanceof Set) {
			for (const entry of value) assertSafeStateValue(entry, seen, `${path}.<set-value>`);
			return;
		}
		if (value instanceof Date || value instanceof ArrayBuffer || ArrayBuffer.isView(value)) return;
		const prototype = Object.getPrototypeOf(value);
		if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) throw new StateCloneError(`State at ${path} contains an unsupported object type.`);
		for (const key of Object.getOwnPropertySymbols(value)) if ((_a = Object.getOwnPropertyDescriptor(value, key)) === null || _a === void 0 ? void 0 : _a.enumerable) throw new StateCloneError(`State at ${path} contains an enumerable symbol key.`);
		const descriptors = Object.getOwnPropertyDescriptors(value);
		for (const [key, descriptor] of Object.entries(descriptors)) {
			if (!(descriptor === null || descriptor === void 0 ? void 0 : descriptor.enumerable)) continue;
			if (isDangerousStateKey(key)) throw new StateCloneError(`State contains dangerous key "${key}".`);
			if (!("value" in descriptor)) throw new StateCloneError(`State at ${path}.${key} contains an accessor property.`);
			assertSafeStateValue(descriptor.value, seen, `${path}.${key}`);
		}
	}
	function cloneFallback(value, seen) {
		var _a, _b;
		if (!isObject$1(value)) {
			if (typeof value === "function" || typeof value === "symbol") throw new StateCloneError(`State contains an unsupported ${typeof value} value.`);
			return value;
		}
		const existing = seen.get(value);
		if (existing !== void 0) return existing;
		if (value instanceof Date) return new Date(value.getTime());
		if (value instanceof ArrayBuffer) return value.slice(0);
		if (ArrayBuffer.isView(value)) {
			if (typeof globalThis.structuredClone === "function") return globalThis.structuredClone(value);
			const source = value;
			return new Uint8Array(source.buffer.slice(source.byteOffset, source.byteOffset + source.byteLength));
		}
		if (value instanceof Map) {
			const result = /* @__PURE__ */ new Map();
			seen.set(value, result);
			for (const [key, entry] of value) result.set(cloneFallback(key, seen), cloneFallback(entry, seen));
			return result;
		}
		if (value instanceof Set) {
			const result = /* @__PURE__ */ new Set();
			seen.set(value, result);
			for (const entry of value) result.add(cloneFallback(entry, seen));
			return result;
		}
		if (Array.isArray(value)) {
			const result = [];
			seen.set(value, result);
			for (const entry of value) result.push(cloneFallback(entry, seen));
			return result;
		}
		const prototype = Object.getPrototypeOf(value);
		if (prototype !== Object.prototype && prototype !== null) throw new StateCloneError(`State contains unsupported object type "${(_b = (_a = prototype === null || prototype === void 0 ? void 0 : prototype.constructor) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : "unknown"}".`);
		const result = Object.create(prototype);
		seen.set(value, result);
		for (const key of Object.keys(value)) {
			if (isDangerousStateKey(key)) throw new StateCloneError(`State contains dangerous key "${key}".`);
			result[key] = cloneFallback(value[key], seen);
		}
		return result;
	}
	function deepFreeze(value, seen = /* @__PURE__ */ new WeakSet()) {
		if (!isObject$1(value) || seen.has(value)) return value;
		seen.add(value);
		if (value instanceof Map) for (const [key, entry] of value) {
			deepFreeze(key, seen);
			deepFreeze(entry, seen);
		}
		else if (value instanceof Set) for (const entry of value) deepFreeze(entry, seen);
		else for (const key of Object.keys(value)) deepFreeze(value[key], seen);
		try {
			Object.freeze(value);
		} catch {}
		return value;
	}
	function cloneStateValue(value) {
		try {
			assertSafeStateValue(value);
			return deepFreeze(cloneFallback(value, /* @__PURE__ */ new Map()));
		} catch (error) {
			if (error instanceof StateCloneError) throw error;
			throw new StateCloneError("State could not be cloned safely.", error);
		}
	}
	function assertSafeImmutableReference(value, path = "$", seen = /* @__PURE__ */ new WeakSet()) {
		var _a, _b;
		if (typeof value === "function" || typeof value === "symbol" || typeof value === "bigint") throw new StateCloneError(`Reference state at ${path} contains an unsupported ${typeof value}.`);
		if (typeof value === "number" && !Number.isFinite(value)) throw new StateCloneError(`Reference state at ${path} contains a non-finite number.`);
		if (!isObject$1(value)) return;
		if (seen.has(value)) throw new StateCloneError(`Reference state at ${path} contains a cyclic reference.`);
		if (!Object.isFrozen(value)) throw new StateCloneError(`Reference state at ${path} must be frozen.`);
		const prototype = Object.getPrototypeOf(value);
		if (!Array.isArray(value) && prototype !== Object.prototype && prototype !== null) throw new StateCloneError(`Reference state at ${path} contains unsupported object type "${(_b = (_a = prototype === null || prototype === void 0 ? void 0 : prototype.constructor) === null || _a === void 0 ? void 0 : _a.name) !== null && _b !== void 0 ? _b : "unknown"}".`);
		seen.add(value);
		for (const key of Object.keys(value)) {
			if (isDangerousStateKey(key)) throw new StateCloneError(`Reference state at ${path} contains dangerous key "${key}".`);
			assertSafeImmutableReference(value[key], Array.isArray(value) ? `${path}[${key}]` : `${path}.${key}`, seen);
		}
		seen.delete(value);
	}

// dist/esm/core-runtime/mutation/bounded-replay-id-tracker.js
	const DEFAULT_RECENT_REPLAY_ID_LIMIT = 1e4;
	var BoundedReplayIdTracker = class {
		constructor(recentLimit = DEFAULT_RECENT_REPLAY_ID_LIMIT) {
			Object.defineProperty(this, "recentLimit", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: recentLimit
			});
			Object.defineProperty(this, "activeIds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "recentCompletedIds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			if (!Number.isSafeInteger(recentLimit) || recentLimit <= 0) throw new RangeError("recentLimit must be a positive safe integer.");
		}
		get activeSize() {
			return this.activeIds.size;
		}
		get recentSize() {
			return this.recentCompletedIds.size;
		}
		has(id) {
			return this.activeIds.has(id) || this.recentCompletedIds.has(id);
		}
		start(id) {
			if (this.has(id)) return false;
			this.activeIds.add(id);
			return true;
		}
		complete(id) {
			if (!this.activeIds.delete(id)) return;
			this.recentCompletedIds.add(id);
			while (this.recentCompletedIds.size > this.recentLimit) {
				const oldest = this.recentCompletedIds.values().next().value;
				if (oldest === void 0) break;
				this.recentCompletedIds.delete(oldest);
			}
		}
		clear() {
			this.activeIds.clear();
			this.recentCompletedIds.clear();
		}
	};

// dist/esm/core-runtime/geometry/geometry-mutation-coordinator.js
	function assertIdentifier$2(value, label) {
		if (value.trim().length === 0 || value.trim() !== value) throw new GeometryMutationError(value || "unknown", `${label} must be non-empty and trimmed.`);
	}
	function freezeGeometry(snapshot) {
		if (!isFiniteAffineMatrix(snapshot.matrix) || !Number.isFinite(snapshot.canvasWidth) || !Number.isFinite(snapshot.canvasHeight) || !Number.isSafeInteger(snapshot.revision) || snapshot.revision < 0) throw new GeometryMutationError("geometry", "captured geometry is malformed.");
		return Object.freeze({
			...snapshot,
			matrix: Object.freeze([...snapshot.matrix]),
			boundingBox: Object.freeze({ ...snapshot.boundingBox })
		});
	}
	function createDescriptor(request, before, after, metadata, provisional) {
		const affineDelta = provisional ? IDENTITY_AFFINE_MATRIX : request.kind === "raster-replace" ? null : computeAffineDelta(before.matrix, after.matrix);
		return Object.freeze({
			id: request.id,
			kind: request.kind,
			operationId: request.operationId,
			before,
			after,
			affineDelta,
			hasReflection: affineDelta ? hasAffineReflection(affineDelta) : false,
			...request.sourceRect ? { sourceRect: Object.freeze({ ...request.sourceRect }) } : {},
			...request.targetSize ? { targetSize: Object.freeze({ ...request.targetSize }) } : {},
			metadata
		});
	}
	var GeometryMutationCoordinator = class {
		constructor(options) {
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "participants", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "usedMutationIds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new BoundedReplayIdTracker()
			});
			Object.defineProperty(this, "activeControllers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "activePromises", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "registrationCounter", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		get isRunning() {
			return this.activePromises.size > 0;
		}
		registerParticipant(participant) {
			this.assertActive("register a participant");
			assertIdentifier$2(participant.id, "Participant id");
			if (!Number.isFinite(participant.order)) throw new GeometryRegistrationError(`Geometry participant "${participant.id}" must use a finite order.`, participant.id);
			if (this.participants.has(participant.id)) throw new GeometryRegistrationError(`Geometry participant "${participant.id}" is already registered.`, participant.id);
			const record = {
				participant: Object.freeze({ ...participant }),
				registrationOrder: this.registrationCounter++
			};
			this.participants.set(participant.id, record);
			return createDisposable(() => {
				if (this.participants.get(participant.id) === record) this.participants.delete(participant.id);
			});
		}
		run(request) {
			this.assertActive("run a geometry mutation");
			let metadata;
			try {
				metadata = this.validateRequest(request);
			} catch (error) {
				return Promise.reject(error);
			}
			if (!this.usedMutationIds.start(request.id)) return Promise.reject(new GeometryMutationError(request.id, "mutation id has already been used."));
			const controller = new AbortController();
			this.activeControllers.add(controller);
			const operation = this.performRun(request, metadata, controller.signal);
			this.activePromises.add(operation);
			return operation.finally(() => {
				this.activePromises.delete(operation);
				this.activeControllers.delete(controller);
				this.usedMutationIds.complete(request.id);
			});
		}
		async dispose() {
			if (this.disposed) return;
			this.disposed = true;
			for (const controller of this.activeControllers) controller.abort(new DOMException("Geometry coordinator was disposed.", "AbortError"));
			await Promise.allSettled([...this.activePromises]);
			this.participants.clear();
			this.usedMutationIds.clear();
		}
		async abortActive(reason) {
			this.assertActive("abort geometry mutations");
			for (const controller of this.activeControllers) controller.abort(reason);
			await Promise.allSettled([...this.activePromises]);
		}
		reset() {
			this.assertActive("reset geometry mutations");
			if (this.activePromises.size > 0) throw new GeometryRegistrationError("Cannot reset while a geometry mutation is active.");
			this.participants.clear();
			this.usedMutationIds.clear();
			this.registrationCounter = 0;
		}
		disposeSync() {
			if (this.disposed) return;
			if (this.activePromises.size > 0) throw new GeometryRegistrationError("Cannot synchronously dispose an active geometry mutation.");
			this.disposed = true;
			this.participants.clear();
			this.usedMutationIds.clear();
		}
		async performRun(request, metadata, signal) {
			var _a, _b;
			let before = null;
			let provisional = null;
			const geometryParticipants = [{
				id: "core:geometry-state",
				order: 0,
				prepare: () => {
					before = freezeGeometry(this.options.state.captureGeometry());
					provisional = createDescriptor(request, before, before, metadata, true);
				}
			}, ...Object.freeze([...this.participants.values()].sort((left, right) => left.participant.order - right.participant.order || left.registrationOrder - right.registrationOrder)).map(({ participant }, index) => ({
				id: participant.id,
				order: index + 1,
				prepare: async (context) => {
					var _a;
					const descriptor = provisional;
					if (!participant.supports(descriptor)) return { supported: false };
					return {
						supported: true,
						value: await ((_a = participant.prepare) === null || _a === void 0 ? void 0 : _a.call(participant, descriptor, this.createParticipantContext(request.id, context.signal)))
					};
				},
				apply: async (descriptor, prepared, context) => {
					if (!prepared.supported) return;
					try {
						await participant.apply(descriptor, prepared.value, this.createParticipantContext(request.id, context.signal));
					} catch (error) {
						if (!(error instanceof GeometryRecoverableObjectError)) throw error;
						this.warnRecoverable(request.id, participant.id, error);
					}
				},
				synchronize: async (descriptor, prepared, context) => {
					var _a;
					if (!prepared.supported) return;
					try {
						await ((_a = participant.synchronize) === null || _a === void 0 ? void 0 : _a.call(participant, descriptor, this.createParticipantContext(request.id, context.signal)));
					} catch (error) {
						if (!(error instanceof GeometryRecoverableObjectError)) throw error;
						this.warnRecoverable(request.id, participant.id, error);
					}
				},
				...participant.rollback ? { rollback: async (prepared, context) => {
					var _a, _b;
					const descriptor = (_a = context.result) !== null && _a !== void 0 ? _a : provisional;
					if (prepared.supported && descriptor) await ((_b = participant.rollback) === null || _b === void 0 ? void 0 : _b.call(participant, descriptor, prepared.value, this.createParticipantContext(request.id, context.signal)));
				} } : {}
			}))];
			try {
				return await this.options.mutations.run({
					id: request.id,
					kind: "geometry",
					operationId: request.operationId,
					conflictDomains: GEOMETRY_MUTATION_CONFLICT_DOMAINS,
					signal,
					...request.parent ? { parent: request.parent } : {},
					metadata,
					participants: geometryParticipants,
					mutate: async (context) => {
						const capturedBefore = before;
						if (!capturedBefore) throw new GeometryMutationError(request.id, "geometry preparation did not capture the before state.");
						await request.mutateBase(Object.freeze({
							signal: context.signal,
							transaction: context
						}));
						await this.options.state.finalizeGeometry();
						const after = freezeGeometry(this.options.state.captureGeometry());
						if (after.revision <= capturedBefore.revision) throw new GeometryMutationError(request.id, `geometry revision must increase (${capturedBefore.revision} -> ${after.revision}).`);
						return createDescriptor(request, capturedBefore, after, metadata, false);
					},
					...request.rollbackBase ? { rollback: async (context) => {
						var _a, _b, _c;
						await ((_a = request.rollbackBase) === null || _a === void 0 ? void 0 : _a.call(request, Object.freeze({
							signal: context.signal,
							cause: context.cause
						})));
						if (before) await ((_c = (_b = this.options.state).restoreGeometry) === null || _c === void 0 ? void 0 : _c.call(_b, before));
					} } : {}
				});
			} catch (error) {
				const failure = this.toGeometryFailure(request.id, error);
				(_b = (_a = this.options).errorSink) === null || _b === void 0 || _b.call(_a, failure);
				throw failure;
			}
		}
		createParticipantContext(mutationId, signal) {
			return Object.freeze({
				signal,
				warnRecoverable: (error, objectIdentity, objectKind) => {
					this.warn({
						code: "GEOMETRY_OBJECT_SKIPPED",
						message: "An overlay transform skipped a malformed or unsupported object.",
						mutationId,
						...objectIdentity === void 0 ? {} : { objectIdentity },
						...objectKind === void 0 ? {} : { objectKind },
						cause: error
					});
				}
			});
		}
		warnRecoverable(mutationId, participantId, error) {
			this.warn({
				code: "GEOMETRY_OBJECT_SKIPPED",
				message: error.message,
				mutationId,
				participantId,
				...error.objectIdentity === void 0 ? {} : { objectIdentity: error.objectIdentity },
				...error.objectKind === void 0 ? {} : { objectKind: error.objectKind },
				cause: error.cause
			});
		}
		toGeometryFailure(mutationId, error) {
			if (error instanceof DocumentMutationUnrecoverableError) return new GeometryUnrecoverableError(mutationId, error.cause, error.rollbackErrors);
			if (error instanceof DocumentMutationError) return new GeometryMutationError(mutationId, error.cause instanceof Error ? error.cause.message : error.message, error.cause, error.rollbackErrors);
			if (error instanceof GeometryMutationError) return error;
			return new GeometryMutationError(mutationId, error instanceof Error ? error.message : "unknown failure.", error);
		}
		validateRequest(request) {
			var _a, _b;
			assertIdentifier$2(request.id, "Mutation id");
			assertIdentifier$2(request.kind, "Mutation kind");
			assertIdentifier$2(request.operationId, "Operation id");
			if (this.usedMutationIds.has(request.id)) throw new GeometryMutationError(request.id, "mutation id has already been used.");
			if (typeof request.mutateBase !== "function") throw new GeometryMutationError(request.id, "mutateBase must be a function.");
			let clonedMetadata;
			let serializedMetadata;
			try {
				clonedMetadata = cloneStateValue((_a = request.metadata) !== null && _a !== void 0 ? _a : {});
				serializedMetadata = JSON.stringify(clonedMetadata);
			} catch (error) {
				throw new GeometryMutationError(request.id, "metadata must be safely JSON-serializable.", error);
			}
			const maxMetadataBytes = (_b = this.options.maxMetadataBytes) !== null && _b !== void 0 ? _b : 65536;
			if (new TextEncoder().encode(serializedMetadata).byteLength > maxMetadataBytes) throw new GeometryMutationError(request.id, `metadata exceeds ${maxMetadataBytes} bytes.`);
			return clonedMetadata;
		}
		warn(warning) {
			var _a, _b, _c, _d;
			try {
				(_b = (_a = this.options).warningSink) === null || _b === void 0 || _b.call(_a, Object.freeze(warning));
			} catch (error) {
				(_d = (_c = this.options).errorSink) === null || _d === void 0 || _d.call(_c, error);
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new GeometryRegistrationError(`Cannot ${operation} after coordinator disposal.`);
		}
	};

// dist/esm/core-runtime/history-commit-router.js
	const unavailableHistory = Object.freeze({
		isAvailable: () => false,
		commit: () => void 0
	});
	var HistoryCommitRouter = class {
		constructor() {
			Object.defineProperty(this, "provider", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: unavailableHistory
			});
			Object.defineProperty(this, "owner", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
		}
		register(owner, provider) {
			if (!isRuntimeIdentifier(owner)) throw new CoreRuntimeError("[ImageEditor] Invalid History provider owner Runtime ID.");
			if (this.owner) throw new CoreRuntimeError(`[ImageEditor] History commit provider is already registered by "${this.owner}".`);
			this.owner = owner;
			this.provider = provider;
			return createDisposable(() => {
				if (this.owner !== owner || this.provider !== provider) return;
				this.owner = null;
				this.provider = unavailableHistory;
			});
		}
		isAvailable() {
			return this.provider.isAvailable();
		}
		commit(record) {
			const coreRecord = Object.freeze({
				operationId: record.operationId,
				before: record.before,
				after: record.after,
				timestamp: record.timestamp,
				detail: record.detail
			});
			return this.provider.commit(coreRecord);
		}
	};

// dist/esm/sdk/core-capabilities.js
	const CORE_STATUS_CAPABILITY = createCapabilityToken("core:status", "1.0.0");
	const CORE_DIAGNOSTICS_CAPABILITY = createCapabilityToken("core:diagnostics", "1.0.0");
	const CORE_PRESENTATION_CAPABILITY = createCapabilityToken("core:presentation", "1.0.0");
	const FABRIC_RUNTIME_CAPABILITY = createCapabilityToken("fabric:runtime", "1.0.0");
	const CANVAS_READ_CAPABILITY = createCapabilityToken("core:canvas-read", "1.0.0");
	const BASE_IMAGE_READ_CAPABILITY = createCapabilityToken("core:base-image-read", "1.0.0");
	const BASE_IMAGE_INFO_CAPABILITY = createCapabilityToken("core:base-image-info", "1.0.0");
	const IMAGE_RESOURCE_POLICY_CAPABILITY = createCapabilityToken("core:image-resource-policy", "1.0.0");
	const RENDER_REQUEST_CAPABILITY = createCapabilityToken("core:render-request", "1.0.0");
	const CANVAS_RESIZE_CAPABILITY = createCapabilityToken("core:canvas-resize", "1.0.0");
	const RASTER_MUTATION_CAPABILITY = createCapabilityToken("core:raster-mutation", "1.0.0");
	const SNAPSHOT_REGISTRATION_CAPABILITY = createCapabilityToken("core:snapshot-registration", "1.0.0");
	const MEMENTO_HISTORY_CAPABILITY = createCapabilityToken("core:memento-history", "1.0.0");
	const GEOMETRY_MUTATION_CAPABILITY = createCapabilityToken("core:geometry", "1.0.0");
	const DOCUMENT_MUTATION_CAPABILITY = createCapabilityToken("core:document-mutation", "1.0.0");
	const EXPORT_CONTRIBUTION_CAPABILITY = createCapabilityToken("core:export", "1.0.0");

// dist/esm/core-runtime/internal-capabilities.js
	const CORE_ENVIRONMENT_CAPABILITY = createCapabilityToken("core:environment", "1.0.0");

// dist/esm/core-runtime/lifecycle.js
	const ALLOWED_TRANSITIONS = {
		configured: ["initializing", "disposing"],
		initializing: [
			"configured",
			"initialized",
			"faulted"
		],
		initialized: ["disposing", "faulted"],
		disposing: ["disposed"],
		disposed: [],
		faulted: ["configured", "disposing"]
	};
	var EditorLifecycleController = class {
		constructor() {
			Object.defineProperty(this, "state", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "configured"
			});
		}
		get current() {
			return this.state;
		}
		beginInitialization() {
			switch (this.state) {
				case "configured":
					this.transition("initializing");
					return;
				case "initializing": throw new EditorInitializationInProgressError();
				case "initialized": throw new EditorAlreadyInitializedError();
				case "disposing": throw new EditorDisposingError("initialize");
				case "disposed": throw new EditorDisposedError("initialize");
				case "faulted": throw new EditorFaultedError("initialize");
			}
		}
		completeInitialization() {
			this.transition("initialized");
		}
		recoverInitialization() {
			this.transition("configured");
		}
		failInitialization() {
			this.transition("faulted");
		}
		failRuntime() {
			if (this.state === "faulted") return;
			if (this.state !== "initialized") throw new CoreRuntimeError(`[ImageEditor] Cannot enter faulted from "${this.state}" during runtime.`, {
				code: "INVALID_LIFECYCLE_TRANSITION",
				behavior: "lifecycle"
			});
			this.transition("faulted");
		}
		recoverFault() {
			if (this.state !== "faulted") throw new CoreRuntimeError(`[ImageEditor] Cannot complete emergency reset from "${this.state}".`, {
				code: "INVALID_LIFECYCLE_TRANSITION",
				behavior: "lifecycle"
			});
			this.transition("configured");
		}
		beginDisposal() {
			if (this.state === "disposing" || this.state === "disposed") return false;
			if (this.state === "initializing") throw new EditorInitializationInProgressError("dispose");
			this.transition("disposing");
			return true;
		}
		completeDisposal() {
			this.transition("disposed");
		}
		assertOperational(operation) {
			switch (this.state) {
				case "initialized": return;
				case "configured": throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} before initialization.`, { code: "EDITOR_NOT_INITIALIZED" });
				case "initializing": throw new EditorInitializationInProgressError(operation);
				case "disposing": throw new EditorDisposingError(operation);
				case "disposed": throw new EditorDisposedError(operation);
				case "faulted": throw new EditorFaultedError(operation);
			}
		}
		assertAvailable(operation) {
			switch (this.state) {
				case "disposing": throw new EditorDisposingError(operation);
				case "disposed": throw new EditorDisposedError(operation);
				case "faulted": throw new EditorFaultedError(operation);
				default: return;
			}
		}
		transition(next) {
			if (!ALLOWED_TRANSITIONS[this.state].includes(next)) throw new CoreRuntimeError(`[ImageEditor] Invalid lifecycle transition from "${this.state}" to "${next}".`, { code: "INVALID_LIFECYCLE_TRANSITION" });
			this.state = next;
		}
	};

// dist/esm/core-runtime/plugin-api-handle.js
	function isProxyablePluginApi(value) {
		return typeof value === "object" && value !== null || typeof value === "function";
	}
	var StablePluginApiHandle = class {
		constructor(pluginId, initialTarget, assertAvailable) {
			Object.defineProperty(this, "pluginId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: pluginId
			});
			Object.defineProperty(this, "assertAvailable", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: assertAvailable
			});
			Object.defineProperty(this, "target", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "methodWrappers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "api", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.target = initialTarget;
			const shadowTarget = typeof initialTarget === "function" ? function stablePluginApi() {} : Object.create(null);
			this.api = new Proxy(shadowTarget, {
				apply: (shadow, thisArgument, argumentsList) => {
					const target = this.requireTarget();
					if (typeof target !== "function") throw this.incompatibleReplayError("is no longer callable");
					return Reflect.apply(target, thisArgument, argumentsList);
				},
				construct: (shadow, argumentsList, newTarget) => {
					const target = this.requireTarget();
					if (typeof target !== "function") throw this.incompatibleReplayError("is no longer constructable");
					const instance = Reflect.construct(target, argumentsList, newTarget);
					if (!isProxyablePluginApi(instance)) throw this.incompatibleReplayError("returned a non-object from its constructor");
					return instance;
				},
				deleteProperty: (shadow, property) => {
					return Reflect.deleteProperty(this.requireTarget(), property);
				},
				get: (shadow, property) => {
					if (property === "then" && (!this.target || !Reflect.has(this.target, property))) return;
					const target = this.requireTarget();
					const value = Reflect.get(target, property, target);
					if (typeof value !== "function") return value;
					return this.getMethodWrapper(property);
				},
				has: (shadow, property) => {
					return Reflect.has(this.requireTarget(), property);
				},
				set: (shadow, property, value) => {
					const target = this.requireTarget();
					return Reflect.set(target, property, value, target);
				}
			});
		}
		assertCompatible(nextTarget) {
			if (typeof nextTarget !== typeof this.api) throw this.incompatibleReplayError("changed between callable and object forms");
		}
		update(nextTarget) {
			this.assertCompatible(nextTarget);
			this.target = nextTarget;
		}
		clear() {
			this.target = null;
		}
		getMethodWrapper(property) {
			const existing = this.methodWrappers.get(property);
			if (existing) return existing;
			const wrapper = (...args) => {
				const target = this.requireTarget();
				const method = Reflect.get(target, property, target);
				if (typeof method !== "function") throw this.incompatibleReplayError(`no longer exposes method "${String(property)}"`);
				return Reflect.apply(method, target, args);
			};
			this.methodWrappers.set(property, wrapper);
			return wrapper;
		}
		requireTarget() {
			this.assertAvailable(`use Plugin API "${this.pluginId}"`);
			if (!this.target) throw new CoreRuntimeError(`[ImageEditor] Plugin API "${this.pluginId}" is no longer available.`, {
				code: "PLUGIN_API_UNAVAILABLE",
				behavior: "lifecycle"
			});
			return this.target;
		}
		incompatibleReplayError(reason) {
			return new CoreRuntimeError(`[ImageEditor] Plugin API "${this.pluginId}" ${reason} during runtime replay.`, {
				code: "PLUGIN_API_REPLAY_INCOMPATIBLE",
				behavior: "lifecycle"
			});
		}
	};

// dist/esm/core-runtime/mutation/document-mutation-coordinator.js
	const DEFAULT_ROLLBACK_TIMEOUT_MS$1 = 3e4;
	const INTERACTIVE_MUTATION_BOUNDARY$1 = Symbol.for("@bensitu/image-editor/internal-interactive-mutation-boundary/v1");
	function getInteractiveMutationBoundary(request) {
		var _a;
		return (_a = Reflect.get(request, INTERACTIVE_MUTATION_BOUNDARY$1)) !== null && _a !== void 0 ? _a : null;
	}
	function requireSealedInteractiveBoundary(transactionId, after) {
		if (!after) throw new DocumentMutationInvariantError(transactionId, /* @__PURE__ */ new Error("Interactive mutation was not sealed before commit."));
		return after;
	}
	function isCancellation(error) {
		return typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
	}
	function assertIdentifier$1(value, label) {
		if (value.trim().length === 0 || value.trim() !== value) throw new DocumentMutationRegistrationError(`${label} must be non-empty and trimmed.`);
	}
	function immutableMetadata(value) {
		const cloned = cloneStateValue(value !== null && value !== void 0 ? value : {});
		if (typeof cloned !== "object" || cloned === null || Array.isArray(cloned)) throw new DocumentMutationRegistrationError("Mutation metadata must be an object.");
		return Object.freeze(cloned);
	}
	var DocumentMutationCoordinator = class {
		constructor(options) {
			var _a;
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "usedTransactionIds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new BoundedReplayIdTracker()
			});
			Object.defineProperty(this, "contextRecords", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new WeakMap()
			});
			Object.defineProperty(this, "activeControllers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "activePromises", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			const rollbackTimeoutMs = (_a = options.rollbackTimeoutMs) !== null && _a !== void 0 ? _a : DEFAULT_ROLLBACK_TIMEOUT_MS$1;
			if (!Number.isSafeInteger(rollbackTimeoutMs) || rollbackTimeoutMs <= 0) throw new DocumentMutationRegistrationError("rollbackTimeoutMs must be a positive safe integer.");
		}
		get isRunning() {
			return this.activePromises.size > 0;
		}
		assertContextActive(context) {
			const record = this.contextRecords.get(context);
			if (!record || record.session.closed || context.signal.aborted) throw new DocumentMutationInvariantError(context.transactionId, /* @__PURE__ */ new Error("The document mutation context is not active."));
		}
		run(request) {
			var _a, _b, _c, _d, _e;
			let normalized;
			let parentRecord;
			try {
				this.assertActive("run a document mutation");
				(_b = (_a = this.options.state).assertOperational) === null || _b === void 0 || _b.call(_a, "run a document mutation");
				normalized = this.normalizeRequest(request);
				parentRecord = normalized.parent ? this.requireParent(normalized.parent) : null;
			} catch (error) {
				return Promise.reject(error);
			}
			if (!this.usedTransactionIds.start(normalized.id)) return Promise.reject(new DocumentMutationRegistrationError(`Transaction id "${normalized.id}" has already been used.`, normalized.id));
			const controller = new AbortController();
			const abort = () => {
				var _a;
				return controller.abort((_a = normalized.signal) === null || _a === void 0 ? void 0 : _a.reason);
			};
			let operation;
			try {
				if ((_c = normalized.signal) === null || _c === void 0 ? void 0 : _c.aborted) abort();
				else (_d = normalized.signal) === null || _d === void 0 || _d.addEventListener("abort", abort, { once: true });
				this.activeControllers.add(controller);
				operation = this.options.operations.run(normalized.operationId, (operationContext) => parentRecord ? this.performNested(normalized, operationContext.token, parentRecord) : this.performTopLevel(normalized, operationContext.token), {
					signal: controller.signal,
					...parentRecord ? { parent: parentRecord.operationToken } : {}
				});
			} catch (error) {
				(_e = normalized.signal) === null || _e === void 0 || _e.removeEventListener("abort", abort);
				this.activeControllers.delete(controller);
				this.usedTransactionIds.complete(normalized.id);
				return Promise.reject(error);
			}
			this.activePromises.add(operation);
			return operation.finally(() => {
				var _a;
				(_a = normalized.signal) === null || _a === void 0 || _a.removeEventListener("abort", abort);
				this.activeControllers.delete(controller);
				this.activePromises.delete(operation);
				this.usedTransactionIds.complete(normalized.id);
			});
		}
		async dispose() {
			if (this.disposed) return;
			this.disposed = true;
			const reason = new DOMException("Document Mutation Coordinator was disposed.", "AbortError");
			for (const controller of this.activeControllers) controller.abort(reason);
			await Promise.allSettled([...this.activePromises]);
			this.activeControllers.clear();
			this.usedTransactionIds.clear();
		}
		async abortActive(reason) {
			this.assertActive("abort document mutations");
			for (const controller of this.activeControllers) controller.abort(reason);
			await Promise.allSettled([...this.activePromises]);
		}
		reset() {
			this.assertActive("reset document mutations");
			if (this.activePromises.size > 0) throw new DocumentMutationRegistrationError("Cannot reset while a document mutation is active.");
			this.usedTransactionIds.clear();
		}
		disposeSync() {
			if (this.disposed) return;
			if (this.activePromises.size > 0) throw new DocumentMutationRegistrationError("Cannot synchronously dispose an active document mutation.");
			this.disposed = true;
			this.usedTransactionIds.clear();
		}
		async performTopLevel(request, operationToken) {
			var _a;
			const interactiveBoundary = getInteractiveMutationBoundary(request);
			const before = (_a = interactiveBoundary === null || interactiveBoundary === void 0 ? void 0 : interactiveBoundary.before) !== null && _a !== void 0 ? _a : this.options.mementos.capture();
			const session = {
				before,
				rollbackEntries: [],
				validators: [],
				diagnostics: [],
				failure: null,
				closed: false
			};
			const context = this.createContext(request, operationToken, session, null);
			let result;
			let committedResult;
			try {
				result = await this.executeRequest(request, context, session);
				if (session.failure) throw session.failure;
				this.throwIfUnavailable(context.signal, request.id);
				this.options.state.requestRender();
				for (const validate of session.validators) {
					this.throwIfUnavailable(context.signal, request.id);
					try {
						await validate();
					} catch (error) {
						throw new DocumentMutationInvariantError(request.id, error);
					}
				}
				this.throwIfUnavailable(context.signal, request.id);
				committedResult = request.describeCommit ? await request.describeCommit(result, context) : result;
				this.throwIfUnavailable(context.signal, request.id);
			} catch (error) {
				session.closed = true;
				throw await this.restoreAfterFailure(request.id, session, error);
			}
			let descriptor;
			try {
				const after = interactiveBoundary ? requireSealedInteractiveBoundary(request.id, interactiveBoundary.after) : this.options.mementos.capture();
				descriptor = Object.freeze({
					transactionId: request.id,
					parentTransactionId: null,
					kind: request.kind,
					operationId: request.operationId,
					conflictDomains: request.conflictDomains,
					metadata: request.metadata,
					diagnostics: Object.freeze([...session.diagnostics]),
					result: committedResult,
					committedAt: Date.now()
				});
				if (this.options.history.isAvailable()) await this.options.history.commit(Object.freeze({
					operationId: request.operationId,
					before,
					after,
					timestamp: descriptor.committedAt,
					detail: descriptor
				}));
			} catch (error) {
				session.closed = true;
				throw await this.restoreAfterFailure(request.id, session, error);
			}
			session.closed = true;
			try {
				await this.options.events.emitCommitted(descriptor);
			} catch (error) {
				this.warn({
					code: "DOCUMENT_COMMITTED_OBSERVER_FAILED",
					message: "A committed document observer failed after the transaction committed.",
					transactionId: request.id,
					cause: error
				});
			}
			return result;
		}
		async performNested(request, operationToken, parentRecord) {
			var _a;
			var _b;
			const parent = request.parent;
			if (!parent) throw new DocumentMutationRegistrationError("Nested mutation requires a parent.");
			const context = this.createContext(request, operationToken, parentRecord.session, parent);
			try {
				return await this.executeRequest(request, context, parentRecord.session);
			} catch (error) {
				(_a = (_b = parentRecord.session).failure) !== null && _a !== void 0 || (_b.failure = normalizeThrownError(error, `[ImageEditor] Nested document mutation "${request.id}" failed with a non-Error value.`));
				throw error;
			}
		}
		async executeRequest(request, context, session) {
			var _a, _b, _c, _d, _e;
			const outcome = { result: void 0 };
			const requestRollback = request.rollback ? {
				enabled: false,
				run: async (cause, signal) => {
					var _a;
					const rollbackContext = this.createRollbackContext(context, cause, outcome.result, signal);
					await ((_a = request.rollback) === null || _a === void 0 ? void 0 : _a.call(request, rollbackContext));
				}
			} : null;
			if (requestRollback) session.rollbackEntries.push(requestRollback);
			const prepared = [];
			for (const participant of request.participants) {
				this.throwIfUnavailable(context.signal, request.id);
				const preparedValue = participant.prepare ? await participant.prepare(context) : void 0;
				prepared.push({
					participant,
					value: preparedValue
				});
				if (participant.rollback) session.rollbackEntries.push({
					enabled: true,
					run: async (cause, signal) => {
						var _a;
						const rollbackContext = this.createRollbackContext(context, cause, outcome.result, signal);
						await ((_a = participant.rollback) === null || _a === void 0 ? void 0 : _a.call(participant, preparedValue, rollbackContext));
					}
				});
			}
			this.throwIfUnavailable(context.signal, request.id);
			if (requestRollback) requestRollback.enabled = true;
			const result = await request.mutate(context);
			outcome.result = result;
			this.throwIfUnavailable(context.signal, request.id);
			for (const entry of prepared) {
				await ((_b = (_a = entry.participant).apply) === null || _b === void 0 ? void 0 : _b.call(_a, result, entry.value, context));
				this.throwIfUnavailable(context.signal, request.id);
			}
			for (const entry of prepared) {
				await ((_d = (_c = entry.participant).synchronize) === null || _d === void 0 ? void 0 : _d.call(_c, result, entry.value, context));
				this.throwIfUnavailable(context.signal, request.id);
			}
			await ((_e = request.synchronize) === null || _e === void 0 ? void 0 : _e.call(request, result, context));
			this.throwIfUnavailable(context.signal, request.id);
			if (request.validate) session.validators.push(async () => {
				var _a;
				return (_a = request.validate) === null || _a === void 0 ? void 0 : _a.call(request, result, context);
			});
			return result;
		}
		createContext(request, operationToken, session, parent) {
			var _a, _b;
			const participantIds = Object.freeze(request.participants.map(({ id }) => id));
			const context = Object.freeze({
				transactionId: request.id,
				parentTransactionId: (_a = parent === null || parent === void 0 ? void 0 : parent.transactionId) !== null && _a !== void 0 ? _a : null,
				operationId: request.operationId,
				conflictDomains: request.conflictDomains,
				historyOwner: parent ? "parent" : "self",
				eventOwner: parent ? "parent" : "self",
				signal: operationToken.signal,
				participantIds,
				metadata: request.metadata
			});
			this.contextRecords.set(context, {
				session,
				operationToken
			});
			session.diagnostics.push(Object.freeze({
				transactionId: request.id,
				parentTransactionId: (_b = parent === null || parent === void 0 ? void 0 : parent.transactionId) !== null && _b !== void 0 ? _b : null,
				participantIds,
				metadata: request.metadata
			}));
			return context;
		}
		createRollbackContext(context, cause, result, signal) {
			return Object.freeze({
				...context,
				signal,
				cause,
				result
			});
		}
		async restoreAfterFailure(transactionId, session, cause) {
			var _a, _b, _c, _d, _e, _f, _g;
			const rollbackErrors = [];
			const rollbackTimeoutMs = (_a = this.options.rollbackTimeoutMs) !== null && _a !== void 0 ? _a : DEFAULT_ROLLBACK_TIMEOUT_MS$1;
			const rollbackController = new AbortController();
			const timeoutError = /* @__PURE__ */ new Error(`Document mutation rollback timed out after ${rollbackTimeoutMs}ms.`);
			timeoutError.name = "TimeoutError";
			const timeout = setTimeout(() => rollbackController.abort(timeoutError), rollbackTimeoutMs);
			const runRollbackTask = async (task) => {
				var _a;
				if (rollbackController.signal.aborted) throw (_a = rollbackController.signal.reason) !== null && _a !== void 0 ? _a : timeoutError;
				let removeAbortListener = () => void 0;
				const aborted = new Promise((resolve, reject) => {
					const abort = () => {
						var _a;
						return reject((_a = rollbackController.signal.reason) !== null && _a !== void 0 ? _a : timeoutError);
					};
					removeAbortListener = () => rollbackController.signal.removeEventListener("abort", abort);
					rollbackController.signal.addEventListener("abort", abort, { once: true });
				});
				try {
					await Promise.race([task(), aborted]);
				} finally {
					removeAbortListener();
				}
			};
			try {
				for (let index = session.rollbackEntries.length - 1; index >= 0; index -= 1) {
					const entry = session.rollbackEntries[index];
					if (!(entry === null || entry === void 0 ? void 0 : entry.enabled)) continue;
					try {
						await runRollbackTask(() => entry.run(cause, rollbackController.signal));
					} catch (error) {
						rollbackErrors.push(error);
					}
				}
				let targetedStateMatches = false;
				if (session.rollbackEntries.some((entry) => entry.enabled) && rollbackErrors.length === 0 && this.options.mementos.matches) try {
					targetedStateMatches = await this.options.mementos.matches(session.before);
				} catch (error) {
					rollbackErrors.push(error);
				}
				if (!targetedStateMatches) try {
					await runRollbackTask(() => this.options.mementos.restore(session.before, {
						rollbackOnFailure: false,
						signal: rollbackController.signal
					}));
				} catch (restoreError) {
					rollbackErrors.push(restoreError);
					const failure = new DocumentMutationUnrecoverableError(transactionId, cause, Object.freeze(rollbackErrors));
					(_c = (_b = this.options).faultSink) === null || _c === void 0 || _c.call(_b, failure);
					(_e = (_d = this.options).errorSink) === null || _e === void 0 || _e.call(_d, failure);
					return failure;
				}
				if (!this.options.state.isDisposed()) try {
					this.options.state.requestRender();
				} catch (error) {
					rollbackErrors.push(error);
				}
			} finally {
				clearTimeout(timeout);
			}
			if (isCancellation(cause)) return cause;
			const failure = cause instanceof DocumentMutationError ? cause : new DocumentMutationError(transactionId, cause instanceof Error ? cause.message : "unknown failure.", cause, Object.freeze(rollbackErrors));
			(_g = (_f = this.options).errorSink) === null || _g === void 0 || _g.call(_f, failure);
			return failure;
		}
		normalizeRequest(request) {
			var _a, _b;
			assertIdentifier$1(request.id, "Transaction id");
			assertIdentifier$1(request.kind, "Mutation kind");
			assertIdentifier$1(request.operationId, "Operation id");
			if (this.usedTransactionIds.has(request.id)) throw new DocumentMutationRegistrationError(`Transaction id "${request.id}" has already been used.`, request.id);
			if (!this.options.operations.has(request.operationId)) throw new DocumentMutationRegistrationError(`Operation "${request.operationId}" is not registered.`, request.id);
			const operation = this.options.operations.get(request.operationId);
			if (!operation) throw new DocumentMutationRegistrationError(`Operation "${request.operationId}" is unavailable.`, request.id);
			if (!Array.isArray(request.conflictDomains) || request.conflictDomains.length === 0 || request.conflictDomains.some((domain) => !operation.conflictDomains.includes(domain))) throw new DocumentMutationRegistrationError("Mutation conflict domains must be covered by its registered operation.", request.id);
			if (typeof request.mutate !== "function") throw new DocumentMutationRegistrationError("Mutation request must define mutate().", request.id);
			const participants = [...(_a = request.participants) !== null && _a !== void 0 ? _a : []];
			const participantIds = /* @__PURE__ */ new Set();
			for (const participant of participants) {
				assertIdentifier$1(participant.id, "Participant id");
				if (!Number.isFinite(participant.order)) throw new DocumentMutationRegistrationError(`Participant "${participant.id}" must use a finite order.`, request.id);
				if (participantIds.has(participant.id)) throw new DocumentMutationRegistrationError(`Participant "${participant.id}" is duplicated.`, request.id);
				participantIds.add(participant.id);
			}
			participants.sort((left, right) => left.order - right.order);
			let metadata;
			let serializedMetadata;
			try {
				metadata = immutableMetadata(request.metadata);
				serializedMetadata = JSON.stringify(metadata);
			} catch (error) {
				if (error instanceof DocumentMutationRegistrationError) throw error;
				throw new DocumentMutationRegistrationError("Mutation metadata must be safely JSON-serializable.", request.id);
			}
			const maxMetadataBytes = (_b = this.options.maxMetadataBytes) !== null && _b !== void 0 ? _b : 65536;
			if (new TextEncoder().encode(serializedMetadata).byteLength > maxMetadataBytes) throw new DocumentMutationRegistrationError(`Mutation metadata exceeds ${maxMetadataBytes} bytes.`, request.id);
			return Object.freeze({
				...request,
				conflictDomains: Object.freeze([...request.conflictDomains]),
				participants: Object.freeze(participants),
				metadata
			});
		}
		requireParent(parent) {
			const record = this.contextRecords.get(parent);
			if (!record || record.session.closed || parent.signal.aborted) throw new DocumentMutationRegistrationError(`Parent transaction "${parent.transactionId}" is not active.`, parent.transactionId);
			return record;
		}
		throwIfUnavailable(signal, transactionId) {
			var _a;
			if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : new DOMException("Document mutation was aborted.", "AbortError");
			if (this.options.state.isDisposed()) throw new DocumentMutationError(transactionId, "Core state is disposed.");
		}
		warn(warning) {
			var _a, _b, _c, _d;
			try {
				(_b = (_a = this.options).warningSink) === null || _b === void 0 || _b.call(_a, Object.freeze(warning));
			} catch (error) {
				(_d = (_c = this.options).errorSink) === null || _d === void 0 || _d.call(_c, error);
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new DocumentMutationRegistrationError(`Cannot ${operation} after coordinator disposal.`);
		}
	};

// dist/esm/core-runtime/state/memento-service.js
	const DEFAULT_ROLLBACK_TIMEOUT_MS = 3e4;
	function createAbortError(message) {
		if (typeof DOMException === "function") return new DOMException(message, "AbortError");
		const error = new Error(message);
		error.name = "AbortError";
		return error;
	}
	function throwIfAborted$1(signal) {
		var _a;
		if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : createAbortError("State restoration was aborted.");
	}
	async function runBoundedRollback(task, timeoutMs) {
		const controller = new AbortController();
		const timeoutError = /* @__PURE__ */ new Error(`Memento rollback timed out after ${timeoutMs}ms.`);
		timeoutError.name = "TimeoutError";
		const timeout = setTimeout(() => controller.abort(timeoutError), timeoutMs);
		let removeAbortListener = () => void 0;
		const aborted = new Promise((resolve, reject) => {
			const abort = () => {
				var _a;
				return reject((_a = controller.signal.reason) !== null && _a !== void 0 ? _a : timeoutError);
			};
			removeAbortListener = () => controller.signal.removeEventListener("abort", abort);
			controller.signal.addEventListener("abort", abort, { once: true });
		});
		try {
			await Promise.race([task(controller.signal), aborted]);
		} finally {
			clearTimeout(timeout);
			removeAbortListener();
		}
	}
	function stateValuesMatch(left, right) {
		if (Object.is(left, right)) return true;
		if (typeof left !== "object" || left === null || typeof right !== "object" || right === null) return false;
		if (Array.isArray(left) !== Array.isArray(right)) return false;
		const leftRecord = left;
		const rightRecord = right;
		const leftKeys = Object.keys(leftRecord);
		const rightKeys = Object.keys(rightRecord);
		if (leftKeys.length !== rightKeys.length) return false;
		return leftKeys.every((key) => Object.prototype.hasOwnProperty.call(rightRecord, key) && stateValuesMatch(leftRecord[key], rightRecord[key]));
	}
	var MementoService = class {
		constructor(coreAdapter, slices) {
			Object.defineProperty(this, "coreAdapter", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: coreAdapter
			});
			Object.defineProperty(this, "slices", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: slices
			});
			Object.defineProperty(this, "trustedMementos", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new WeakSet()
			});
			Object.defineProperty(this, "revision", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "restoring", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		capture() {
			this.assertActive("capture a memento");
			if (this.restoring) throw new StateRegistrationError("Cannot capture a new memento during restoration.");
			return this.captureInternal();
		}
		isTrusted(value) {
			return typeof value === "object" && value !== null && this.trustedMementos.has(value);
		}
		matches(memento) {
			this.assertActive("compare a memento");
			if (!this.isTrusted(memento)) return false;
			const current = this.captureInternal(false);
			return stateValuesMatch(current.core, memento.core) && stateValuesMatch(current.plugins, memento.plugins);
		}
		async restore(memento, options = {}) {
			var _a;
			this.assertActive("restore a memento");
			if (!this.isTrusted(memento)) throw new MementoRestoreError("core", "restore", /* @__PURE__ */ new Error("Untrusted memento."));
			if (this.restoring) throw new MementoRestoreError("core", "restore", /* @__PURE__ */ new Error("Reentrant memento restoration is not allowed."));
			const rollbackTimeoutMs = (_a = options.rollbackTimeoutMs) !== null && _a !== void 0 ? _a : DEFAULT_ROLLBACK_TIMEOUT_MS;
			if (!Number.isSafeInteger(rollbackTimeoutMs) || rollbackTimeoutMs <= 0) throw new MementoRestoreError("core", "restore", /* @__PURE__ */ new TypeError("rollbackTimeoutMs must be a positive safe integer."));
			const controller = new AbortController();
			const providedSignal = options.signal;
			const abort = () => controller.abort(providedSignal === null || providedSignal === void 0 ? void 0 : providedSignal.reason);
			providedSignal === null || providedSignal === void 0 || providedSignal.addEventListener("abort", abort, { once: true });
			if (providedSignal === null || providedSignal === void 0 ? void 0 : providedSignal.aborted) abort();
			this.restoring = true;
			let rollback = null;
			try {
				if (options.rollbackOnFailure !== false) rollback = this.captureInternal(false);
				await this.restoreInternal(memento, "trusted-memento", controller.signal);
			} catch (error) {
				if (!rollback) {
					if (error instanceof MementoRestoreError) throw error;
					throw new MementoRestoreError("core", "restore", error);
				}
				const rollbackMemento = rollback;
				const rollbackErrors = [];
				try {
					await runBoundedRollback((signal) => this.restoreInternal(rollbackMemento, "rollback", signal), rollbackTimeoutMs);
				} catch (rollbackError) {
					rollbackErrors.push(rollbackError);
				}
				if (error instanceof MementoRestoreError) throw new MementoRestoreError(error.sliceId, "restore", error.cause, rollbackErrors);
				throw new MementoRestoreError("core", "restore", error, rollbackErrors);
			} finally {
				providedSignal === null || providedSignal === void 0 || providedSignal.removeEventListener("abort", abort);
				this.restoring = false;
			}
		}
		dispose() {
			this.disposed = true;
		}
		reset() {
			this.assertActive("reset MementoService");
			if (this.restoring) throw new StateRegistrationError("Cannot reset MementoService during restoration.");
			this.trustedMementos = /* @__PURE__ */ new WeakSet();
			this.revision = 0;
		}
		captureInternal(validateReferenceIdentity = true) {
			var _a;
			const capturedAt = Date.now();
			const context = Object.freeze({
				mode: "memento",
				capturedAt
			});
			let core;
			try {
				core = cloneStateValue(this.coreAdapter.capture(context));
				assertSafeImmutableReference(core);
			} catch (error) {
				throw new MementoCaptureError("core", error);
			}
			const plugins = Object.create(null);
			for (const slice of this.slices.list()) try {
				const captured = slice.capture(context);
				let capturePolicy = (_a = slice.capturePolicy) !== null && _a !== void 0 ? _a : "always";
				let data;
				if (capturePolicy === "reference") {
					if (validateReferenceIdentity) {
						const validation = slice.validate(captured, {
							sliceId: slice.id,
							version: slice.version
						});
						if (!validation.valid || validation.value !== captured) throw new Error(validation.valid ? "Reference validation must preserve the captured identity." : validation.message);
						assertSafeImmutableReference(captured);
						data = captured;
					} else {
						data = cloneStateValue(captured);
						capturePolicy = "always";
					}
				} else data = cloneStateValue(captured);
				assertSafeImmutableReference(data);
				plugins[slice.id] = Object.freeze({
					version: slice.version,
					capturePolicy,
					data
				});
			} catch (error) {
				throw new MementoCaptureError(slice.id, error);
			}
			const memento = Object.freeze({
				revision: ++this.revision,
				capturedAt,
				core,
				plugins: Object.freeze(plugins)
			});
			this.trustedMementos.add(memento);
			return memento;
		}
		async restoreInternal(memento, mode, signal) {
			var _a;
			const context = Object.freeze({
				mode,
				signal
			});
			throwIfAborted$1(signal);
			try {
				await this.coreAdapter.restore(cloneStateValue(memento.core), context);
			} catch (error) {
				throw new MementoRestoreError("core", mode === "rollback" ? "rollback" : "restore", error);
			}
			for (const slice of this.slices.list()) {
				throwIfAborted$1(signal);
				const entry = memento.plugins[slice.id];
				try {
					if (!entry) {
						await ((_a = slice.clearState) === null || _a === void 0 ? void 0 : _a.call(slice, context));
						continue;
					}
					if (entry.version !== slice.version) throw new Error(`Captured version ${entry.version} does not match installed version ${slice.version}.`);
					await slice.restore(entry.capturePolicy === "reference" ? entry.data : cloneStateValue(entry.data), context);
				} catch (error) {
					throw new MementoRestoreError(slice.id, mode === "rollback" ? "rollback" : "restore", error);
				}
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new StateRegistrationError(`Cannot ${operation} after MementoService disposal.`);
		}
	};

// dist/esm/core-runtime/state/object-property-registry.js
	function assertIdentifier(value, label) {
		if (value.trim().length === 0 || value.trim() !== value) throw new StateRegistrationError(`${label} must be a non-empty trimmed string.`);
	}
	var ObjectPropertyRegistry = class {
		constructor() {
			Object.defineProperty(this, "properties", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: {
					records: /* @__PURE__ */ new Map(),
					snapshot: Object.freeze([])
				}
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(registration) {
			this.assertActive();
			if (!isRuntimeIdentifier(registration.owner)) throw new StateRegistrationError("Invalid object property owner Runtime ID.", registration.owner);
			if (registration.keys.length === 0) throw new StateRegistrationError(`Object property registration for "${registration.owner}" must include a key.`);
			const keys = [...new Set(registration.keys)];
			for (const key of keys) {
				assertIdentifier(key, "Object property key");
				if (isDangerousStateKey(key)) throw new StateRegistrationError(`Object property key "${key}" is forbidden.`);
				const existing = this.properties.records.get(key);
				if (existing && existing.owner !== registration.owner) throw new StateRegistrationError(`Object property "${key}" is already owned by "${existing.owner}".`);
			}
			let keySetChanged = false;
			for (const key of keys) {
				const existing = this.properties.records.get(key);
				if (existing) existing.references += 1;
				else {
					this.properties.records.set(key, {
						owner: registration.owner,
						references: 1
					});
					keySetChanged = true;
				}
			}
			if (keySetChanged) this.properties.snapshot = Object.freeze([...this.properties.records.keys()]);
			return createDisposable(() => {
				let registeredKeyRemoved = false;
				for (const key of keys) {
					const record = this.properties.records.get(key);
					if (!record || record.owner !== registration.owner) continue;
					record.references -= 1;
					if (record.references === 0) {
						this.properties.records.delete(key);
						registeredKeyRemoved = true;
					}
				}
				if (registeredKeyRemoved) this.properties.snapshot = Object.freeze([...this.properties.records.keys()]);
			});
		}
		listKeys() {
			this.assertActive();
			return this.properties.snapshot;
		}
		getOwner(key) {
			var _a, _b;
			this.assertActive();
			return (_b = (_a = this.properties.records.get(key)) === null || _a === void 0 ? void 0 : _a.owner) !== null && _b !== void 0 ? _b : null;
		}
		dispose() {
			if (this.disposed) return;
			this.properties.records.clear();
			this.properties.snapshot = Object.freeze([]);
			this.disposed = true;
		}
		assertActive() {
			if (this.disposed) throw new StateRegistrationError("Object property registry is disposed.");
		}
	};

// dist/esm/core-runtime/state/image-data-url.js
	const PNG_SIGNATURE = [
		137,
		80,
		78,
		71,
		13,
		10,
		26,
		10
	];
	const HEADER_PROBE_BASE64_CHARACTERS = Math.ceil(262144 / 3) * 4;
	const MAX_DATA_URL_HEADER_LENGTH = 64;
	const ASCII_CHUNK_SIZE = 8192;
	function matchesAscii(bytes, offset, value) {
		if (offset < 0 || offset + value.length > bytes.length) return false;
		for (let index = 0; index < value.length; index += 1) if (bytes[offset + index] !== value.charCodeAt(index)) return false;
		return true;
	}
	function uint16BE(bytes, offset) {
		if (offset < 0 || offset + 2 > bytes.length) return null;
		return bytes[offset] << 8 | bytes[offset + 1];
	}
	function uint16LE(bytes, offset) {
		if (offset < 0 || offset + 2 > bytes.length) return null;
		return bytes[offset] | bytes[offset + 1] << 8;
	}
	function uint24LE(bytes, offset) {
		if (offset < 0 || offset + 3 > bytes.length) return null;
		return bytes[offset] | bytes[offset + 1] << 8 | bytes[offset + 2] << 16;
	}
	function uint32BE(bytes, offset) {
		if (offset < 0 || offset + 4 > bytes.length) return null;
		return bytes[offset] * 16777216 + (bytes[offset + 1] << 16 | bytes[offset + 2] << 8 | bytes[offset + 3]);
	}
	function positiveDimensions(width, height) {
		return width !== null && height !== null && width > 0 && height > 0 ? Object.freeze({
			width,
			height
		}) : null;
	}
	function readPngDimensions(bytes) {
		if (bytes.length < 24 || !PNG_SIGNATURE.every((byte, index) => bytes[index] === byte) || !matchesAscii(bytes, 12, "IHDR")) return null;
		return positiveDimensions(uint32BE(bytes, 16), uint32BE(bytes, 20));
	}
	function isJpegStartOfFrame(marker) {
		return marker >= 192 && marker <= 195 || marker >= 197 && marker <= 199 || marker >= 201 && marker <= 203 || marker >= 205 && marker <= 207;
	}
	function readJpegDimensions(bytes) {
		if (bytes.length < 4 || bytes[0] !== 255 || bytes[1] !== 216) return null;
		let offset = 2;
		while (offset + 1 < bytes.length) {
			while (offset < bytes.length && bytes[offset] === 255) offset += 1;
			if (offset >= bytes.length) return null;
			const marker = bytes[offset];
			offset += 1;
			if (marker === 218 || marker === 217) return null;
			if (marker === 1 || marker >= 208 && marker <= 215) continue;
			const length = uint16BE(bytes, offset);
			if (length === null || length < 2 || offset + length > bytes.length) return null;
			if (isJpegStartOfFrame(marker) && length >= 7) return positiveDimensions(uint16BE(bytes, offset + 5), uint16BE(bytes, offset + 3));
			offset += length;
		}
		return null;
	}
	function readEncodedJpegDimensions(value, payloadOffset) {
		const payload = value.slice(payloadOffset).replace(/\s/gu, "");
		const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
		const length = Math.floor(payload.length * 3 / 4) - (payload.endsWith("==") ? 2 : payload.endsWith("=") ? 1 : 0);
		const byte = (index) => {
			const offset = Math.floor(index / 3) * 4;
			const position = index % 3;
			const left = alphabet.indexOf(payload[offset + position]);
			const right = alphabet.indexOf(payload[offset + position + 1]);
			return position === 0 ? left << 2 | right >> 4 : position === 1 ? (left & 15) << 4 | right >> 2 : (left & 3) << 6 | right;
		};
		if (length < 4 || byte(0) !== 255 || byte(1) !== 216) return null;
		let offset = 2;
		while (offset + 3 < length) {
			if (byte(offset) !== 255) return null;
			while (offset < length && byte(offset) === 255) offset += 1;
			const marker = byte(offset++);
			if (marker === 218 || marker === 217) return null;
			if (marker === 1 || marker >= 208 && marker <= 215) continue;
			const segmentLength = byte(offset) << 8 | byte(offset + 1);
			if (segmentLength < 2 || offset + segmentLength > length) return null;
			if (isJpegStartOfFrame(marker) && segmentLength >= 7) return positiveDimensions(byte(offset + 5) << 8 | byte(offset + 6), byte(offset + 3) << 8 | byte(offset + 4));
			offset += segmentLength;
		}
		return null;
	}
	function readWebpDimensions(bytes) {
		var _a, _b;
		if (bytes.length < 20 || !matchesAscii(bytes, 0, "RIFF") || !matchesAscii(bytes, 8, "WEBP")) return null;
		if (matchesAscii(bytes, 12, "VP8X") && bytes.length >= 30) {
			const width = uint24LE(bytes, 24);
			const height = uint24LE(bytes, 27);
			return width === null || height === null ? null : Object.freeze({
				width: width + 1,
				height: height + 1
			});
		}
		if (matchesAscii(bytes, 12, "VP8 ") && bytes.length >= 30) return positiveDimensions(((_a = uint16LE(bytes, 26)) !== null && _a !== void 0 ? _a : 0) & 16383, ((_b = uint16LE(bytes, 28)) !== null && _b !== void 0 ? _b : 0) & 16383);
		if (matchesAscii(bytes, 12, "VP8L") && bytes.length >= 25 && bytes[20] === 47) return Object.freeze({
			width: 1 + bytes[21] + ((bytes[22] & 63) << 8),
			height: 1 + (bytes[22] >> 6) + (bytes[23] << 2) + ((bytes[24] & 15) << 10)
		});
		return null;
	}
	function decodePrefix(encoded) {
		if (!encoded) return /* @__PURE__ */ new Uint8Array();
		const remainder = encoded.length % 4;
		if (remainder === 1) return null;
		const padded = remainder === 0 ? encoded : `${encoded}${"=".repeat(4 - remainder)}`;
		const buffer = globalThis.Buffer;
		if (buffer) return buffer.from(padded, "base64");
		if (typeof globalThis.atob !== "function") return null;
		try {
			const binary = globalThis.atob(padded);
			return Uint8Array.from(binary, (character) => character.charCodeAt(0));
		} catch {
			return null;
		}
	}
	function isBase64Character(code) {
		return code >= 65 && code <= 90 || code >= 97 && code <= 122 || code >= 48 && code <= 57 || code === 43 || code === 47;
	}
	function prefixToString(prefix, length) {
		let result = "";
		for (let offset = 0; offset < length; offset += ASCII_CHUNK_SIZE) result += String.fromCharCode(...prefix.subarray(offset, Math.min(length, offset + ASCII_CHUNK_SIZE)));
		return result;
	}
	function scanBase64Payload(value, payloadOffset) {
		const prefix = new Uint8Array(HEADER_PROBE_BASE64_CHARACTERS);
		let prefixLength = 0;
		let encodedLength = 0;
		let padding = 0;
		let sawPadding = false;
		for (let index = payloadOffset; index < value.length; index += 1) {
			const code = value.charCodeAt(index);
			if (isBase64Character(code)) {
				if (sawPadding) return null;
			} else if (code === 61) {
				sawPadding = true;
				padding += 1;
				if (padding > 2) return null;
			} else if (/\s/u.test(value[index])) continue;
			else return null;
			encodedLength += 1;
			if (prefixLength < prefix.length) {
				prefix[prefixLength] = code;
				prefixLength += 1;
			}
		}
		const remainder = encodedLength % 4;
		if (remainder === 1 || padding > 0 && remainder !== 0) return null;
		return Object.freeze({
			encodedBytes: Math.max(0, Math.floor(encodedLength * 3 / 4) - padding),
			prefix: prefixToString(prefix, prefixLength)
		});
	}
	function inspectEncodedImageDataUrl(value) {
		var _a;
		const commaIndex = value.indexOf(",");
		if (commaIndex < 0 || commaIndex > MAX_DATA_URL_HEADER_LENGTH) return null;
		const header = value.slice(0, commaIndex).toLowerCase();
		let mimeType;
		if (header === "data:image/png;base64") mimeType = "image/png";
		else if (header === "data:image/jpeg;base64") mimeType = "image/jpeg";
		else if (header === "data:image/webp;base64") mimeType = "image/webp";
		else return null;
		const payload = scanBase64Payload(value, commaIndex + 1);
		if (!payload) return null;
		const decodedPrefix = decodePrefix(payload.prefix);
		const dimensions = decodedPrefix ? mimeType === "image/png" ? readPngDimensions(decodedPrefix) : mimeType === "image/webp" ? readWebpDimensions(decodedPrefix) : (_a = readJpegDimensions(decodedPrefix)) !== null && _a !== void 0 ? _a : readEncodedJpegDimensions(value, commaIndex + 1) : null;
		return Object.freeze({
			mimeType,
			encodedBytes: payload.encodedBytes,
			dimensions
		});
	}

// dist/esm/core-runtime/state/snapshot-service.js
	const EXTERNAL_RESOURCE_KEYS = /* @__PURE__ */ new Set([
		"href",
		"source",
		"src",
		"url"
	]);
	function isExternalResourceKey(propertyName) {
		if (!propertyName) return false;
		const normalized = propertyName.toLowerCase();
		return EXTERNAL_RESOURCE_KEYS.has(normalized) || normalized.endsWith("url");
	}
	const DEFAULT_SNAPSHOT_LIMITS = Object.freeze({
		maxInputBytes: 16777216,
		maxDepth: 64,
		maxObjectCount: 1e5,
		maxPluginCount: 256,
		maxPluginPayloadBytes: 4194304,
		maxMetadataBytes: 262144,
		maxStringLength: 16777216,
		maxDataUrlBytes: 16777216,
		maxDecodedPixels: 5e7,
		maxImageDimension: 32768,
		externalUrlPolicy: "reject"
	});
	let textEncoder$1;
	function byteLength(value) {
		return (textEncoder$1 !== null && textEncoder$1 !== void 0 ? textEncoder$1 : textEncoder$1 = new TextEncoder()).encode(value).byteLength;
	}
	function normalizeResourceUrl(value) {
		let start = 0;
		while (start < value.length && value.charCodeAt(start) <= 32) start += 1;
		return value.slice(start).replace(/[\t\r\n]/gu, "");
	}
	function inspectTree(value, limits, path = "$", depth = 0, ancestors = /* @__PURE__ */ new WeakSet(), counter = { count: 0 }, propertyName) {
		if (depth > limits.maxDepth) throw new SnapshotValidationError(`nesting exceeds ${limits.maxDepth}.`, path);
		if (value === null || typeof value !== "object") {
			if (typeof value === "number" && !Number.isFinite(value)) throw new SnapshotValidationError("number must be finite.", path);
			if (typeof value === "string") {
				if (value.length > limits.maxStringLength) throw new SnapshotValidationError(`string length exceeds ${limits.maxStringLength}.`, path);
				if (/^data:/iu.test(value)) {
					const inspection = inspectEncodedImageDataUrl(value);
					if (!inspection) throw new SnapshotValidationError("Data URL must be a base64 PNG, JPEG, or WebP image.", path);
					if (inspection.encodedBytes > limits.maxDataUrlBytes) throw new SnapshotValidationError(`Data URL exceeds ${limits.maxDataUrlBytes} bytes.`, path);
					if (!inspection.dimensions) throw new SnapshotValidationError("Image dimensions could not be determined.", path);
					if (inspection.dimensions) {
						const { width, height } = inspection.dimensions;
						if (width * height > limits.maxDecodedPixels) throw new SnapshotValidationError(`decoded pixel count exceeds ${limits.maxDecodedPixels}.`, path);
						if (width > limits.maxImageDimension || height > limits.maxImageDimension) throw new SnapshotValidationError(`image dimensions exceed ${limits.maxImageDimension}.`, path);
					}
				} else if (limits.externalUrlPolicy === "reject" && isExternalResourceKey(propertyName) && /^(?:[a-z][a-z\d+.-]*:|\/\/)/iu.test(normalizeResourceUrl(value))) throw new SnapshotValidationError("external URL references are forbidden.", path);
			}
			if (typeof value === "function" || typeof value === "symbol" || typeof value === "bigint") throw new SnapshotValidationError(`unsupported ${typeof value} value.`, path);
			return;
		}
		counter.count += 1;
		if (counter.count > limits.maxObjectCount) throw new SnapshotValidationError(`object count exceeds ${limits.maxObjectCount}.`, path);
		if (ancestors.has(value)) throw new SnapshotValidationError("cyclic value.", path);
		const prototype = Object.getPrototypeOf(value);
		if (prototype !== Object.prototype && prototype !== null && !Array.isArray(value)) throw new SnapshotValidationError("only plain objects and arrays are accepted.", path);
		if (Object.prototype.hasOwnProperty.call(value, "toJSON") || Object.getOwnPropertySymbols(value).length > 0) throw new SnapshotValidationError("toJSON hooks and symbol properties are forbidden.", path);
		ancestors.add(value);
		for (const key of Object.keys(value)) {
			if (isDangerousStateKey(key)) throw new SnapshotValidationError(`dangerous key "${key}" is forbidden.`, `${path}.${key}`);
			const descriptor = Object.getOwnPropertyDescriptor(value, key);
			if (!descriptor || !("value" in descriptor)) throw new SnapshotValidationError("accessor properties are forbidden.", `${path}.${key}`);
			const nestedValue = descriptor.value;
			inspectTree(nestedValue, limits, `${path}.${key}`, depth + 1, ancestors, counter, key);
			if (key === "metadata" || key.endsWith("Metadata")) {
				if (byteLength(JSON.stringify(nestedValue)) > limits.maxMetadataBytes) throw new SnapshotValidationError(`metadata exceeds ${limits.maxMetadataBytes} bytes.`, `${path}.${key}`);
			}
		}
		ancestors.delete(value);
	}
	function sortJsonValue(entry) {
		if (Array.isArray(entry)) return entry.map(sortJsonValue);
		if (entry && typeof entry === "object") {
			const result = {};
			for (const key of Object.keys(entry).sort()) result[key] = sortJsonValue(entry[key]);
			return result;
		}
		return entry;
	}
	function stringifyStableJson(value) {
		return JSON.stringify(sortJsonValue(value));
	}
	function stableJson(value, limits) {
		inspectTree(value, limits);
		return stringifyStableJson(value);
	}
	function parseInput(input, limits) {
		if (typeof input !== "string") {
			inspectTree(input, limits);
			if (byteLength(JSON.stringify(input)) > limits.maxInputBytes) throw new SnapshotValidationError(`input exceeds ${limits.maxInputBytes} bytes.`);
			return input;
		}
		if (byteLength(input) > limits.maxInputBytes) throw new SnapshotValidationError(`input exceeds ${limits.maxInputBytes} bytes.`);
		try {
			const parsed = JSON.parse(input);
			inspectTree(parsed, limits);
			return parsed;
		} catch (error) {
			if (error instanceof SnapshotValidationError) throw error;
			throw new SnapshotValidationError("input is not valid JSON.", "$", error);
		}
	}
	function isRecord$9(value) {
		return typeof value === "object" && value !== null && !Array.isArray(value);
	}
	function isUnsupportedCanvasEnvelope(value) {
		if ("schema" in value || !Array.isArray(value.objects) || !isRecord$9(value._editorState)) return false;
		const editorState = value._editorState;
		return [
			"currentScale",
			"currentRotation",
			"baseImageScale"
		].every((key) => typeof editorState[key] === "number");
	}
	var SnapshotService = class {
		constructor(coreAdapter, slices, mementos, warningSink, limits = DEFAULT_SNAPSHOT_LIMITS) {
			Object.defineProperty(this, "coreAdapter", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: coreAdapter
			});
			Object.defineProperty(this, "slices", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: slices
			});
			Object.defineProperty(this, "mementos", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mementos
			});
			Object.defineProperty(this, "warningSink", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: warningSink
			});
			Object.defineProperty(this, "limits", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: limits
			});
			Object.defineProperty(this, "opaque", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "prepared", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new WeakSet()
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		capture() {
			this.assertActive("capture a public snapshot");
			const context = Object.freeze({
				mode: "snapshot",
				capturedAt: Date.now()
			});
			const plugins = Object.create(null);
			for (const [id, entry] of this.opaque) plugins[id] = cloneStateValue(entry);
			for (const slice of this.slices.list()) plugins[slice.id] = Object.freeze({
				version: slice.version,
				data: cloneStateValue(slice.capture(context))
			});
			return Object.freeze({
				schema: "image-editor.state",
				version: 3,
				core: cloneStateValue(this.coreAdapter.capture(context)),
				plugins: Object.freeze(plugins)
			});
		}
		stringify() {
			return stableJson(this.capture(), this.limits);
		}
		async load(input, options = {}) {
			this.assertActive("load a public snapshot");
			const prepared = await this.prepareForLoad(input, options);
			await this.loadPrepared(prepared, options);
		}
		prepare(input, options = {}) {
			this.assertActive("prepare a public snapshot");
			return this.prepareParsed(parseInput(input, this.limits), options);
		}
		async prepareForLoad(input, options = {}) {
			var _a, _b;
			this.assertActive("prepare a public snapshot");
			const parsed = parseInput(input, this.limits);
			if (!((_a = options.migrations) === null || _a === void 0 ? void 0 : _a.length) || isRecord$9(parsed) && parsed.schema === "image-editor.state" && parsed.version === 3) return this.prepareParsed(parsed, options);
			const immutableInput = cloneStateValue(parsed);
			const migration = options.migrations.find((candidate) => candidate.canMigrate(immutableInput));
			if (!migration) return this.prepareParsed(parsed, options);
			const context = options.signal ? { signal: options.signal } : {};
			const migrated = await migration.migrate(immutableInput, context);
			(_b = options.signal) === null || _b === void 0 || _b.throwIfAborted();
			return this.prepareParsed(parseInput(migrated, this.limits), options);
		}
		prepareParsed(input, options) {
			var _a, _b, _c, _d;
			const snapshot = this.validateEnvelope(input);
			const policy = (_a = options.missingPluginPolicy) !== null && _a !== void 0 ? _a : "warn-and-skip";
			const coreValidation = this.coreAdapter.validateSnapshot(snapshot.core);
			if (!coreValidation.valid) throw new SnapshotValidationError(coreValidation.message, (_b = coreValidation.path) !== null && _b !== void 0 ? _b : "$.core");
			const validatedSlices = [];
			const opaqueSlices = [];
			for (const [id, entry] of Object.entries(snapshot.plugins)) {
				if (byteLength(stringifyStableJson(entry.data)) > this.limits.maxPluginPayloadBytes) throw new SnapshotValidationError(`plugin payload exceeds ${this.limits.maxPluginPayloadBytes} bytes.`, `$.plugins.${id}.data`);
				const slice = this.slices.get(id);
				if (!slice) {
					if (policy === "error") throw new SnapshotValidationError("required plugin is not installed.", `$.plugins.${id}`);
					if (policy === "preserve-opaque") opaqueSlices.push(Object.freeze({
						id,
						entry: cloneStateValue(entry)
					}));
					(_c = this.warningSink) === null || _c === void 0 || _c.call(this, {
						code: "SNAPSHOT_PLUGIN_MISSING",
						message: `Snapshot data for missing plugin "${id}" was ${policy === "preserve-opaque" ? "preserved opaquely" : "skipped"}.`,
						sliceId: id
					});
					continue;
				}
				if (entry.version !== slice.version) throw new SnapshotValidationError(`version ${entry.version} is incompatible with installed version ${slice.version}.`, `$.plugins.${id}.version`);
				const validation = slice.validate(entry.data, {
					sliceId: id,
					version: entry.version
				});
				if (!validation.valid) throw new SnapshotValidationError(validation.message, (_d = validation.path) !== null && _d !== void 0 ? _d : `$.plugins.${id}.data`);
				validatedSlices.push(Object.freeze({
					id,
					value: cloneStateValue(validation.value)
				}));
			}
			const prepared = Object.freeze({
				core: cloneStateValue(coreValidation.value),
				validatedSlices: Object.freeze(validatedSlices),
				opaqueSlices: Object.freeze(opaqueSlices)
			});
			this.prepared.add(prepared);
			return prepared;
		}
		async loadPrepared(prepared, options = {}) {
			var _a, _b, _c, _d;
			this.assertActive("load a prepared public snapshot");
			if (!this.prepared.has(prepared)) throw new SnapshotValidationError("prepared snapshot is not trusted.");
			const before = options.rollbackOnFailure === false ? null : this.mementos.capture();
			const controller = new AbortController();
			const abort = () => {
				var _a;
				return controller.abort((_a = options.signal) === null || _a === void 0 ? void 0 : _a.reason);
			};
			(_a = options.signal) === null || _a === void 0 || _a.addEventListener("abort", abort, { once: true });
			if ((_b = options.signal) === null || _b === void 0 ? void 0 : _b.aborted) abort();
			const context = Object.freeze({
				mode: "public-snapshot",
				signal: controller.signal
			});
			const validatedSlices = new Map(prepared.validatedSlices.map(({ id, value }) => [id, value]));
			const nextOpaque = new Map(prepared.opaqueSlices.map(({ id, entry }) => [id, entry]));
			try {
				await this.coreAdapter.restore(cloneStateValue(prepared.core), context);
				for (const slice of this.slices.list()) if (validatedSlices.has(slice.id)) await slice.restore(validatedSlices.get(slice.id), context);
				else await ((_c = slice.clearState) === null || _c === void 0 ? void 0 : _c.call(slice, context));
				this.opaque = nextOpaque;
			} catch (error) {
				if (!before) throw error;
				try {
					await this.mementos.restore(before, { rollbackOnFailure: false });
				} catch (rollbackError) {
					const combinedError = /* @__PURE__ */ new Error("Snapshot load and rollback both failed.");
					combinedError.causes = Object.freeze([error, rollbackError]);
					throw new SnapshotValidationError("load failed and rollback could not restore the previous state.", "$", combinedError);
				}
				throw error;
			} finally {
				(_d = options.signal) === null || _d === void 0 || _d.removeEventListener("abort", abort);
			}
		}
		dispose() {
			this.opaque.clear();
			this.disposed = true;
		}
		reset() {
			this.assertActive("reset SnapshotService");
			this.opaque.clear();
			this.prepared = /* @__PURE__ */ new WeakSet();
		}
		validateEnvelope(value) {
			if (!isRecord$9(value)) throw new SnapshotValidationError("snapshot must be an object.");
			if (isUnsupportedCanvasEnvelope(value)) throw new SnapshotVersionUnsupportedError(typeof value.version === "number" ? value.version : "unversioned");
			if (value.schema !== "image-editor.state") throw new SnapshotValidationError("schema must be \"image-editor.state\".", "$.schema");
			if (value.version !== 3) throw new SnapshotVersionUnsupportedError(typeof value.version === "number" ? value.version : "unversioned");
			if (!isRecord$9(value.core)) throw new SnapshotValidationError("core must be an object.", "$.core");
			if (!isRecord$9(value.plugins)) throw new SnapshotValidationError("plugins must be an object.", "$.plugins");
			const entries = Object.entries(value.plugins);
			if (entries.length > this.limits.maxPluginCount) throw new SnapshotValidationError(`plugin count exceeds ${this.limits.maxPluginCount}.`, "$.plugins");
			const plugins = Object.create(null);
			for (const [id, entry] of entries) {
				if (!isRuntimeIdentifier(id) || isDangerousStateKey(id)) throw new SnapshotValidationError("plugin id is invalid.", `$.plugins.${id}`);
				if (!isRecord$9(entry) || !Number.isSafeInteger(entry.version) || Number(entry.version) <= 0) throw new SnapshotValidationError("plugin entry requires a positive integer version and data.", `$.plugins.${id}`);
				plugins[id] = Object.freeze({
					version: Number(entry.version),
					data: entry.data
				});
			}
			return Object.freeze({
				schema: "image-editor.state",
				version: 3,
				core: cloneStateValue(value.core),
				plugins: Object.freeze(plugins)
			});
		}
		assertActive(operation) {
			if (this.disposed) throw new StateRegistrationError(`Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/core-runtime/state/state-slice-registry.js
	function assertDefinition(definition) {
		if (!isRuntimeIdentifier(definition.id)) throw new StateRegistrationError("Invalid State Slice Runtime ID.", definition.id);
		if (!Number.isSafeInteger(definition.version) || definition.version <= 0) throw new StateRegistrationError(`State slice "${definition.id}" must use a positive integer version.`, definition.id);
		if (typeof definition.capture !== "function" || typeof definition.validate !== "function" || typeof definition.restore !== "function") throw new StateRegistrationError(`State slice "${definition.id}" has an incomplete contract.`, definition.id);
		if (definition.capturePolicy !== void 0 && definition.capturePolicy !== "always" && definition.capturePolicy !== "reference") throw new StateRegistrationError(`State slice "${definition.id}" capturePolicy must be "always" or "reference".`, definition.id);
	}
	var StateSliceRegistry = class {
		constructor() {
			Object.defineProperty(this, "definitions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: {
					records: /* @__PURE__ */ new Map(),
					snapshot: Object.freeze([])
				}
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(definition) {
			var _a;
			this.assertActive();
			assertDefinition(definition);
			if (this.definitions.records.has(definition.id)) throw new StateRegistrationError(`State slice "${definition.id}" is already registered.`, definition.id);
			const stored = Object.freeze({
				...definition,
				capturePolicy: (_a = definition.capturePolicy) !== null && _a !== void 0 ? _a : "always"
			});
			this.definitions.records.set(definition.id, stored);
			this.definitions.snapshot = Object.freeze([...this.definitions.records.values()]);
			return createDisposable(() => {
				if (this.definitions.records.get(definition.id) === stored) {
					this.definitions.records.delete(definition.id);
					this.definitions.snapshot = Object.freeze([...this.definitions.records.values()]);
				}
			});
		}
		get(id) {
			var _a;
			this.assertActive();
			return (_a = this.definitions.records.get(id)) !== null && _a !== void 0 ? _a : null;
		}
		list() {
			this.assertActive();
			return this.definitions.snapshot;
		}
		dispose() {
			if (this.disposed) return;
			this.definitions.records.clear();
			this.definitions.snapshot = Object.freeze([]);
			this.disposed = true;
		}
		assertActive() {
			if (this.disposed) throw new StateRegistrationError("State slice registry is disposed.");
		}
	};

// dist/esm/core-runtime/state/transient-object-registry.js
	var TransientObjectRegistry = class {
		constructor(warningSink) {
			Object.defineProperty(this, "warningSink", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: warningSink
			});
			Object.defineProperty(this, "predicates", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: {
					records: [],
					snapshot: Object.freeze([])
				}
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		register(owner, predicate) {
			this.assertActive();
			if (!isRuntimeIdentifier(owner)) throw new StateRegistrationError("Invalid transient predicate owner Runtime ID.");
			if (typeof predicate !== "function") throw new StateRegistrationError(`Transient predicate for "${owner}" must be a function.`);
			const record = {
				owner,
				predicate
			};
			this.predicates.records.push(record);
			this.predicates.snapshot = Object.freeze([...this.predicates.records]);
			return createDisposable(() => {
				const index = this.predicates.records.indexOf(record);
				if (index < 0) return;
				this.predicates.records.splice(index, 1);
				this.predicates.snapshot = Object.freeze([...this.predicates.records]);
			});
		}
		isTransient(object) {
			var _a;
			this.assertActive();
			const snapshot = this.predicates.snapshot;
			for (const record of snapshot) try {
				if (record.predicate(object)) return true;
			} catch (error) {
				(_a = this.warningSink) === null || _a === void 0 || _a.call(this, {
					code: "TRANSIENT_PREDICATE_FAILED",
					message: `Transient object predicate owned by "${record.owner}" failed.`,
					details: Object.freeze({
						owner: record.owner,
						cause: error
					})
				});
				throw new StateRegistrationError(`Transient object classification failed for "${record.owner}".`);
			}
			return false;
		}
		dispose() {
			if (this.disposed) return;
			this.predicates.records.length = 0;
			this.predicates.snapshot = Object.freeze([]);
			this.disposed = true;
		}
		assertActive() {
			if (this.disposed) throw new StateRegistrationError("Transient object registry is disposed.");
		}
	};

// dist/esm/core-runtime/image-editor-core.js
	const DEFAULT_EXPORT_FILE_NAME = "edited_image";
	const DEFAULT_CORE_OPTIONS = Object.freeze({
		canvasWidth: 800,
		canvasHeight: 600,
		backgroundColor: "transparent",
		layoutMode: "expand",
		imagePreprocessing: Object.freeze({
			downsample: true,
			maxWidth: 4e3,
			maxHeight: 3e3,
			quality: .92,
			format: null,
			preserveSourceFormat: true,
			normalizeExifOrientation: true
		}),
		groupSelection: true,
		maxInputBytes: 33554432,
		maxInputPixels: 67108864,
		imageLoadTimeoutMs: 3e4,
		maxExportPixels: 67108864,
		maxExportDimension: 16384,
		exportMultiplier: 1,
		exportDefaults: Object.freeze({
			area: "image",
			format: "png",
			quality: .92,
			multiplier: 1,
			fileName: DEFAULT_EXPORT_FILE_NAME,
			contributors: Object.freeze({})
		}),
		initialImageBase64: ""
	});
	const MAX_RETAINED_DIAGNOSTICS = 1e3;
	function positiveFinite(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
	}
	function positiveInteger(value, fallback) {
		return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : fallback;
	}
	function unitInterval(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 1 ? value : fallback;
	}
	function isLayoutMode(value) {
		return value === "fit" || value === "cover" || value === "expand";
	}
	function isImageMimeType(value) {
		return value === "image/jpeg" || value === "image/png" || value === "image/webp";
	}
	function resolveImagePreprocessing(options, base = DEFAULT_CORE_OPTIONS.imagePreprocessing) {
		var _a, _b, _c;
		return Object.freeze({
			downsample: (_a = options === null || options === void 0 ? void 0 : options.downsample) !== null && _a !== void 0 ? _a : base.downsample,
			maxWidth: positiveInteger(options === null || options === void 0 ? void 0 : options.maxWidth, base.maxWidth),
			maxHeight: positiveInteger(options === null || options === void 0 ? void 0 : options.maxHeight, base.maxHeight),
			quality: unitInterval(options === null || options === void 0 ? void 0 : options.quality, base.quality),
			format: (options === null || options === void 0 ? void 0 : options.format) === null || isImageMimeType(options === null || options === void 0 ? void 0 : options.format) ? options.format : base.format,
			preserveSourceFormat: (_b = options === null || options === void 0 ? void 0 : options.preserveSourceFormat) !== null && _b !== void 0 ? _b : base.preserveSourceFormat,
			normalizeExifOrientation: (_c = options === null || options === void 0 ? void 0 : options.normalizeExifOrientation) !== null && _c !== void 0 ? _c : base.normalizeExifOrientation
		});
	}
	function exportFormat(value, fallback) {
		return value === "png" || value === "jpeg" || value === "webp" ? value : fallback;
	}
	function exportArea(value, fallback) {
		return value === "image" || value === "canvas" ? value : fallback;
	}
	function resolveExportDefaults(options, exportMultiplier) {
		var _a;
		const defaults = DEFAULT_CORE_OPTIONS.exportDefaults;
		const fileName = typeof (options === null || options === void 0 ? void 0 : options.fileName) === "string" ? options.fileName.trim() : void 0;
		return Object.freeze({
			area: exportArea(options === null || options === void 0 ? void 0 : options.area, defaults.area),
			format: exportFormat(options === null || options === void 0 ? void 0 : options.format, defaults.format),
			quality: unitInterval(options === null || options === void 0 ? void 0 : options.quality, defaults.quality),
			multiplier: positiveFinite(options === null || options === void 0 ? void 0 : options.multiplier, exportMultiplier),
			fileName: fileName || defaults.fileName,
			contributors: Object.freeze({ ...(_a = options === null || options === void 0 ? void 0 : options.contributors) !== null && _a !== void 0 ? _a : {} })
		});
	}
	function resolveExportOptions(options, defaults) {
		var _a;
		const fileName = typeof options.fileName === "string" ? options.fileName.trim() : void 0;
		return Object.freeze({
			area: exportArea(options.area, defaults.area),
			format: exportFormat(options.format, defaults.format),
			quality: unitInterval(options.quality, defaults.quality),
			multiplier: positiveFinite(options.multiplier, defaults.multiplier),
			fileName: fileName || defaults.fileName,
			contributors: Object.freeze({
				...defaults.contributors,
				...(_a = options.contributors) !== null && _a !== void 0 ? _a : {}
			})
		});
	}
	function exportFileName(baseName, format) {
		const extension = format === "jpeg" ? "jpg" : format;
		let cleaned = [...baseName].filter((character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127).join("").replace(/[\u202a-\u202e\u2066-\u2069<>:"/\\|?*]/gu, "_").trim().replace(/[. ]+$/u, "") || DEFAULT_EXPORT_FILE_NAME;
		if (/^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/iu.test(cleaned)) cleaned = `_${cleaned}`;
		return /\.(?:jpe?g|png|webp)$/iu.test(cleaned) ? cleaned.replace(/\.(?:jpe?g|png|webp)$/iu, `.${extension}`) : `${cleaned}.${extension}`;
	}
	function resolveOptions(options) {
		var _a, _b, _c;
		const layoutMode = options.defaultLayoutMode;
		const exportMultiplier = positiveFinite(options.exportMultiplier, DEFAULT_CORE_OPTIONS.exportMultiplier);
		return Object.freeze({
			canvasWidth: positiveFinite(options.canvasWidth, DEFAULT_CORE_OPTIONS.canvasWidth),
			canvasHeight: positiveFinite(options.canvasHeight, DEFAULT_CORE_OPTIONS.canvasHeight),
			backgroundColor: (_a = options.backgroundColor) !== null && _a !== void 0 ? _a : DEFAULT_CORE_OPTIONS.backgroundColor,
			layoutMode: isLayoutMode(layoutMode) ? layoutMode : DEFAULT_CORE_OPTIONS.layoutMode,
			imagePreprocessing: resolveImagePreprocessing(options.imagePreprocessing),
			groupSelection: (_b = options.groupSelection) !== null && _b !== void 0 ? _b : DEFAULT_CORE_OPTIONS.groupSelection,
			maxInputBytes: positiveInteger(options.maxInputBytes, DEFAULT_CORE_OPTIONS.maxInputBytes),
			maxInputPixels: positiveInteger(options.maxInputPixels, DEFAULT_CORE_OPTIONS.maxInputPixels),
			imageLoadTimeoutMs: positiveInteger(options.imageLoadTimeoutMs, DEFAULT_CORE_OPTIONS.imageLoadTimeoutMs),
			maxExportPixels: positiveInteger(options.maxExportPixels, DEFAULT_CORE_OPTIONS.maxExportPixels),
			maxExportDimension: positiveInteger(options.maxExportDimension, DEFAULT_CORE_OPTIONS.maxExportDimension),
			exportMultiplier,
			exportDefaults: resolveExportDefaults(options.exportDefaults, exportMultiplier),
			initialImageBase64: (_c = options.initialImageBase64) !== null && _c !== void 0 ? _c : "",
			...options.onError ? { onError: options.onError } : {},
			...options.onWarning ? { onWarning: options.onWarning } : {}
		});
	}
	function resolveElement$1(target, ownerDocument) {
		if (!target) return null;
		if (typeof target === "string") return ownerDocument.getElementById(target);
		return target;
	}
	function loadAbortError(message) {
		return new DOMException(message, "AbortError");
	}
	function loadAbortReason(signal, message) {
		const reason = signal.reason;
		return reason instanceof DOMException && reason.name === "AbortError" ? reason : loadAbortError(message);
	}
	function isLoadCancellation(error) {
		return typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
	}
	function readImageFile(file, signal) {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			const abort = () => {
				reader.abort();
				reject(loadAbortReason(signal, "Image file read was aborted."));
			};
			if (signal.aborted) {
				reject(loadAbortReason(signal, "Image file read was aborted."));
				return;
			}
			reader.onerror = () => reject(new CoreRuntimeError("[ImageEditor] Image file could not be read.", {
				code: "IMAGE_FILE_READ_FAILED",
				cause: reader.error
			}));
			reader.onload = () => {
				if (typeof reader.result === "string" && reader.result.startsWith("data:")) resolve(reader.result);
				else reject(new CoreRuntimeError("[ImageEditor] Image file reader did not produce a Data URL.", { code: "IMAGE_FILE_RESULT_INVALID" }));
			};
			reader.onloadend = () => signal.removeEventListener("abort", abort);
			signal.addEventListener("abort", abort, { once: true });
			try {
				reader.readAsDataURL(file);
			} catch (error) {
				signal.removeEventListener("abort", abort);
				reject(error);
			}
		});
	}
	function withCoreTimeout(task, timeoutMs, label, signal, disposeLateResult) {
		return new Promise((resolve, reject) => {
			const startedAt = Date.now();
			const controller = new AbortController();
			let settled = false;
			const finish = (body) => {
				if (settled) return;
				settled = true;
				clearTimeout(timeoutId);
				signal.removeEventListener("abort", abort);
				body();
			};
			const abort = () => {
				const reason = loadAbortReason(signal, `${label} was aborted.`);
				controller.abort(reason);
				finish(() => reject(reason));
			};
			const timeoutId = setTimeout(() => {
				const timeoutError = new CoreRuntimeError(`[ImageEditor] ${label} timed out after ${Date.now() - startedAt}ms.`, { code: "IMAGE_LOAD_TIMEOUT" });
				controller.abort(timeoutError);
				finish(() => reject(timeoutError));
			}, timeoutMs);
			signal.addEventListener("abort", abort, { once: true });
			if (signal.aborted) {
				abort();
				return;
			}
			try {
				task(controller.signal).then((value) => {
					if (settled) {
						try {
							disposeLateResult === null || disposeLateResult === void 0 || disposeLateResult(value);
						} catch {}
						return;
					}
					finish(() => resolve(value));
				}, (error) => finish(() => reject(error)));
			} catch (error) {
				finish(() => reject(error));
			}
		});
	}
	function toAffineMatrix(value) {
		if (value.length !== 6 || value.some((entry) => !Number.isFinite(entry))) throw new CoreRuntimeError("[ImageEditor] Base image returned a malformed transform matrix.");
		return Object.freeze([
			value[0],
			value[1],
			value[2],
			value[3],
			value[4],
			value[5]
		]);
	}
	function markBaseImage(image) {
		image.editorObjectKind = "baseImage";
		return image;
	}
	function isCoreImageInfo(value) {
		if (!value || typeof value !== "object") return false;
		const candidate = value;
		return typeof candidate.width === "number" && typeof candidate.height === "number" && typeof candidate.naturalWidth === "number" && typeof candidate.naturalHeight === "number" && (candidate.mimeType === null || isImageMimeType(candidate.mimeType)) && typeof candidate.geometryRevision === "number";
	}
	function reportSafely(callback, error, message, fallback) {
		try {
			callback === null || callback === void 0 || callback(error, message);
		} catch (callbackError) {
			fallback("[ImageEditor] Error callback failed.", callbackError);
		}
	}
	function createDisposalCompletion() {
		let resolve;
		let reject;
		return {
			promise: new Promise((onComplete, onFailure) => {
				resolve = onComplete;
				reject = onFailure;
			}),
			resolve,
			reject
		};
	}
	function dataUrlToFile(dataUrl, fileName) {
		var _a;
		const commaIndex = dataUrl.indexOf(",");
		const header = commaIndex < 0 ? "" : dataUrl.slice(0, commaIndex);
		const mimeType = (_a = /^data:([^;,]+);base64$/iu.exec(header)) === null || _a === void 0 ? void 0 : _a[1];
		if (!mimeType) throw new CoreRuntimeError("[ImageEditor] Export did not produce a base64 Data URL.");
		const payload = dataUrl.slice(commaIndex + 1);
		const buffer = globalThis.Buffer;
		let bytes;
		if (buffer) bytes = buffer.from(payload, "base64");
		else {
			const binary = atob(payload);
			bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
		}
		return new File([bytes], fileName, { type: mimeType });
	}
	var ImageEditorCore = class {
		constructor(fabric, options = {}) {
			Object.defineProperty(this, "fabric", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: fabric
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "slices", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new StateSliceRegistry()
			});
			Object.defineProperty(this, "objectProperties", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new ObjectPropertyRegistry()
			});
			Object.defineProperty(this, "transientObjects", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "externalObjects", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "history", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new HistoryCommitRouter()
			});
			Object.defineProperty(this, "exportContributors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new ExportContributorRegistry()
			});
			Object.defineProperty(this, "mementos", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "snapshots", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "documentMutations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "geometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "plugins", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "installationPlan", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "pluginApiHandles", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "lifecycle", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new EditorLifecycleController()
			});
			Object.defineProperty(this, "viewportCache", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new ViewportCache()
			});
			Object.defineProperty(this, "canvas", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "canvasElement", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "containerElement", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "placeholderElement", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "baseImage", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "imageMimeType", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "imageLoaded", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "baseImageScale", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 1
			});
			Object.defineProperty(this, "layoutMode", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "geometryRevision", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "loadSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "latestLoadSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "stateLoadSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "initialImageLoadActive", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "initializationCompletion", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposePromise", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "emergencyResetPromise", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "diagnostics", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "statusListeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "responsiveSubscriptions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "lastRuntimeStatus", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "relayoutSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			if (!fabric || typeof fabric.Canvas !== "function" || typeof fabric.FabricImage !== "function") throw new CoreRuntimeError("[ImageEditor] ImageEditorCore requires a supported Fabric.js module.");
			this.options = resolveOptions(options);
			this.layoutMode = this.options.layoutMode;
			this.transientObjects = new TransientObjectRegistry((warning) => {
				var _a;
				this.reportWarning((_a = warning.details) === null || _a === void 0 ? void 0 : _a.cause, warning.message);
			});
			this.externalObjects = new TransientObjectRegistry((warning) => {
				var _a;
				this.reportWarning((_a = warning.details) === null || _a === void 0 ? void 0 : _a.cause, warning.message);
			});
			this.objectProperties.register({
				owner: "core:host",
				keys: ["editorObjectKind"]
			});
			const stateAdapter = new CanvasCoreStateAdapter({
				getCanvas: () => this.canvas,
				getBaseImage: () => this.baseImage,
				setBaseImage: (image) => {
					this.baseImage = image;
					this.imageLoaded = image !== null;
				},
				getImageMimeType: () => this.imageMimeType,
				setImageMimeType: (value) => {
					this.imageMimeType = value;
				},
				getBaseImageScale: () => this.baseImageScale,
				setBaseImageScale: (value) => {
					this.baseImageScale = value;
				},
				getGeometryRevision: () => this.geometryRevision,
				setGeometryRevision: (value) => {
					this.geometryRevision = value;
				},
				setCanvasSize: (width, height) => this.setCanvasSize(width, height),
				isDisposed: () => this.lifecycle.current === "disposed"
			}, this.objectProperties, this.transientObjects, this.externalObjects, {
				maxDecodedPixels: Math.min(this.options.maxInputPixels, this.options.maxExportPixels),
				maxImageDimension: Math.min(DEFAULT_SNAPSHOT_LIMITS.maxImageDimension, this.options.maxExportDimension),
				decodeTimeoutMs: this.options.imageLoadTimeoutMs
			});
			this.mementos = new MementoService(stateAdapter, this.slices);
			this.snapshots = new SnapshotService(stateAdapter, this.slices, this.mementos, (warning) => {
				var _a;
				return this.reportWarning((_a = warning.details) === null || _a === void 0 ? void 0 : _a.cause, warning.message);
			}, Object.freeze({
				...DEFAULT_SNAPSHOT_LIMITS,
				maxInputBytes: Math.ceil(this.options.maxInputBytes * 4 / 3) + 1048576,
				maxStringLength: Math.ceil(this.options.maxInputBytes * 4 / 3) + 1024,
				maxDataUrlBytes: this.options.maxInputBytes,
				maxDecodedPixels: Math.min(this.options.maxInputPixels, this.options.maxExportPixels),
				maxImageDimension: Math.min(DEFAULT_SNAPSHOT_LIMITS.maxImageDimension, this.options.maxExportDimension)
			}));
			this.documentMutations = new DocumentMutationCoordinator({
				mementos: this.mementos,
				operations: {
					has: (operationId) => {
						var _a, _b;
						return (_b = (_a = this.plugins) === null || _a === void 0 ? void 0 : _a.hasOperation(operationId)) !== null && _b !== void 0 ? _b : false;
					},
					get: (operationId) => {
						var _a, _b;
						return (_b = (_a = this.plugins) === null || _a === void 0 ? void 0 : _a.getOperationForHost(operationId)) !== null && _b !== void 0 ? _b : null;
					},
					run: (operationId, task, operationOptions) => {
						if (!this.plugins) throw new Error("Plugin Manager is not ready.");
						return this.plugins.runOperationForHost(operationId, null, (args, context) => {
							return task(context);
						}, operationOptions);
					}
				},
				state: {
					requestRender: () => this.requestRender(),
					isDisposed: () => this.lifecycle.current === "disposed",
					assertOperational: (operation) => this.assertDocumentMutationOperational(operation)
				},
				history: this.history,
				events: { emitCommitted: (descriptor) => this.emitDocumentCommitted(descriptor) },
				warningSink: (warning) => this.reportWarning(warning.cause, warning.message),
				errorSink: (error) => {
					if (!this.initialImageLoadActive) this.reportError(error, "Document mutation failed.");
				},
				faultSink: (error) => this.enterFaulted(error)
			});
			this.geometry = new GeometryMutationCoordinator({
				mutations: this.documentMutations,
				state: {
					captureGeometry: () => this.captureGeometry(),
					finalizeGeometry: () => {
						var _a;
						this.finalizeBaseImageGeometry();
						(_a = this.baseImage) === null || _a === void 0 || _a.setCoords();
						this.geometryRevision += 1;
					},
					restoreGeometry: (snapshot) => {
						this.setCanvasSize(snapshot.canvasWidth, snapshot.canvasHeight);
						this.geometryRevision = snapshot.revision;
					},
					requestRender: () => this.requestRender(),
					isDisposed: () => this.isDisposingOrDisposed()
				},
				warningSink: (warning) => this.reportWarning(warning.cause, warning.message),
				errorSink: (error) => this.reportError(error, "Geometry mutation failed.")
			});
			this.plugins = this.createPluginManager();
		}
		use(plugin) {
			this.lifecycle.assertAvailable("install a plugin");
			const outcome = this.plugins.installSyncForHost(plugin);
			this.installationPlan.push(Object.freeze({ definition: outcome.installedPlugin }));
			return this.publishPluginApi(plugin.ref.id, outcome.api);
		}
		install(pluginsOrPlan) {
			this.lifecycle.assertAvailable("install a plugin batch");
			const plugins = isPluginPlan(pluginsOrPlan) ? pluginsOrPlan.plugins : pluginsOrPlan;
			const outcome = this.plugins.installBatchSync(plugins);
			for (const plugin of outcome.installedPlugins) this.installationPlan.push(Object.freeze({ definition: plugin }));
			const resolveApi = (plugin) => {
				const api = outcome.apisByPluginId.get(plugin.ref.id);
				if (api === void 0) throw new PluginNotInstalledError(plugin.ref.id);
				return this.publishPluginApi(plugin.ref.id, api);
			};
			if (isPluginPlan(pluginsOrPlan)) return resolvePluginPlanApis(pluginsOrPlan, resolveApi);
			return Object.freeze(pluginsOrPlan.map((plugin) => resolveApi(plugin)));
		}
		getPlugin(ref) {
			const api = this.plugins.get(ref);
			return api === null ? null : this.publishPluginApi(ref.id, api);
		}
		requirePlugin(ref) {
			const api = this.getPlugin(ref);
			if (api === null) throw new PluginNotInstalledError(ref.id);
			return api;
		}
		getPluginById(pluginId) {
			const api = this.plugins.getById(pluginId);
			return api === null ? null : this.publishPluginApi(pluginId, api);
		}
		getLifecycleState() {
			return this.lifecycle.current;
		}
		getRuntimeStatus() {
			const lifecycle = this.lifecycle.current;
			let busy = this.geometry.isRunning || this.documentMutations.isRunning;
			let activeToolId = null;
			if (lifecycle !== "disposed") try {
				busy = busy || this.plugins.hasRunningOperations();
				activeToolId = this.plugins.getActiveToolIdForHost();
			} catch {}
			return Object.freeze({
				lifecycle,
				initialized: lifecycle === "initialized",
				imageLoaded: this.isImageLoaded(),
				busy,
				activeToolId,
				layoutMode: this.layoutMode,
				geometryRevision: this.geometryRevision
			});
		}
		subscribeStatus(listener, options = {}) {
			this.assertNotDisposed("subscribe to runtime status");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Status listener must be a function.");
			this.statusListeners.add(listener);
			if (options.emitCurrent !== false) this.invokeStatusListener(listener, this.getRuntimeStatus());
			let active = true;
			return Object.freeze({ dispose: () => {
				if (!active) return;
				active = false;
				this.statusListeners.delete(listener);
			} });
		}
		on(eventName, listener) {
			this.assertNotDisposed("subscribe to a Core event");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Core event listener must be a function.");
			return this.plugins.onCommittedForHost(eventName, listener);
		}
		getDiagnostics() {
			return Object.freeze([...this.diagnostics]);
		}
		async init(elements) {
			this.lifecycle.beginInitialization();
			let completeInitialization;
			this.initializationCompletion = new Promise((resolve) => {
				completeInitialization = resolve;
			});
			this.emitRuntimeStatus();
			let pluginInitializationStarted = false;
			let pluginInitializationCompleted = false;
			let initialImageLoadStarted = false;
			try {
				this.createCanvas(elements);
				pluginInitializationStarted = true;
				await this.plugins.initialize();
				pluginInitializationCompleted = true;
				if (this.options.initialImageBase64) {
					initialImageLoadStarted = true;
					this.initialImageLoadActive = true;
					try {
						await this.performImageLoad(this.inspectLoadSource(this.options.initialImageBase64));
					} finally {
						this.initialImageLoadActive = false;
					}
				} else this.updatePlaceholder();
				this.lifecycle.completeInitialization();
				this.emitRuntimeStatus();
			} catch (error) {
				this.initialImageLoadActive = false;
				const cleanupErrors = await this.rollbackInitialization(error, pluginInitializationStarted, pluginInitializationCompleted);
				if (cleanupErrors.length > 0) {
					this.lifecycle.failInitialization();
					this.recordDiagnostic(error, "Initialization failed and cleanup was incomplete.");
					for (const cleanupError of cleanupErrors) this.recordDiagnostic(cleanupError, "Initialization cleanup failed.");
				} else this.lifecycle.recoverInitialization();
				this.emitRuntimeStatus();
				if (initialImageLoadStarted) this.reportError(error, "Initial image load failed.");
				throw error;
			} finally {
				completeInitialization();
				this.initializationCompletion = null;
			}
		}
		createCanvas(elements) {
			var _a, _b, _c, _d, _e, _f;
			const ownerDocument = typeof elements.canvas === "string" ? globalThis.document : (_a = elements.canvas) === null || _a === void 0 ? void 0 : _a.ownerDocument;
			if (!ownerDocument) throw new CoreRuntimeError("[ImageEditor] Canvas document is unavailable.");
			const canvasElement = resolveElement$1(elements.canvas, ownerDocument);
			if (!canvasElement || canvasElement.tagName.toLowerCase() !== "canvas" || typeof canvasElement.getContext !== "function") throw new CoreRuntimeError("[ImageEditor] Core canvas element was not found.");
			this.canvasElement = canvasElement;
			this.containerElement = (_b = resolveElement$1(elements.canvasContainer, ownerDocument)) !== null && _b !== void 0 ? _b : canvasElement.parentElement;
			this.placeholderElement = resolveElement$1(elements.imagePlaceholder, ownerDocument);
			const containerWidth = Math.floor((_d = (_c = this.containerElement) === null || _c === void 0 ? void 0 : _c.clientWidth) !== null && _d !== void 0 ? _d : 0);
			const containerHeight = Math.floor((_f = (_e = this.containerElement) === null || _e === void 0 ? void 0 : _e.clientHeight) !== null && _f !== void 0 ? _f : 0);
			const hasVisibleContainer = containerWidth > 0 && containerHeight > 0;
			const initialWidth = Math.max(1, Math.ceil(hasVisibleContainer ? containerWidth : this.options.canvasWidth));
			const initialHeight = Math.max(1, Math.ceil(hasVisibleContainer ? containerHeight : this.options.canvasHeight));
			this.assertRasterBudget(initialWidth, initialHeight, this.fabric.config.devicePixelRatio);
			this.canvas = new this.fabric.Canvas(canvasElement, {
				width: initialWidth,
				height: initialHeight,
				backgroundColor: this.options.backgroundColor,
				selection: this.options.groupSelection,
				preserveObjectStacking: false
			});
		}
		async loadImage(source, options = {}) {
			this.assertReady("load an image");
			await this.performImageLoad(this.inspectLoadSource(source), options);
		}
		inspectLoadSource(source) {
			const encodedImage = inspectEncodedImageDataUrl(source);
			if (!encodedImage) throw new CoreRuntimeError("[ImageEditor] Unsupported image Data URL.");
			if (encodedImage.encodedBytes > this.options.maxInputBytes) throw new CoreRuntimeError("[ImageEditor] Image input exceeds maxInputBytes.");
			if (!encodedImage.dimensions) throw new CoreRuntimeError("[ImageEditor] Image dimensions could not be determined.");
			if (!this.isInputRasterWithinBudget(encodedImage.dimensions.width, encodedImage.dimensions.height)) throw new CoreRuntimeError("[ImageEditor] Image input dimensions exceed the configured budget.");
			return {
				source,
				mimeType: encodedImage.mimeType,
				dimensions: encodedImage.dimensions
			};
		}
		async performImageLoad(input, options = {}) {
			if (options.concurrency && options.concurrency !== "replace-pending") throw new CoreRuntimeError("[ImageEditor] Unsupported load concurrency policy.");
			const preprocessing = resolveImagePreprocessing(options.preprocessing, this.options.imagePreprocessing);
			try {
				await this.plugins.runOperationForHost(coreOperationIds.loadImage, input, async (request, operationContext) => {
					const sequence = ++this.loadSequence;
					this.latestLoadSequence = sequence;
					const { source: loadSource, mimeType: sourceMimeType, dimensions } = "file" in request ? this.inspectLoadSource(await withCoreTimeout((signal) => readImageFile(request.file, signal), this.options.imageLoadTimeoutMs, "Image file read", operationContext.signal)) : request;
					const processed = requiresImagePreprocessing(sourceMimeType, dimensions.width, dimensions.height, preprocessing) ? await withCoreTimeout((signal) => {
						var _a, _b;
						return preprocessImageDataUrl({
							source: loadSource,
							mimeType: sourceMimeType,
							width: dimensions.width,
							height: dimensions.height,
							options: preprocessing,
							ownerDocument: (_b = (_a = this.canvasElement) === null || _a === void 0 ? void 0 : _a.ownerDocument) !== null && _b !== void 0 ? _b : globalThis.document,
							signal
						});
					}, this.options.imageLoadTimeoutMs, "Image preprocessing", operationContext.signal) : Object.freeze({
						source: loadSource,
						mimeType: sourceMimeType,
						width: 0,
						height: 0,
						sourceWidth: 0,
						sourceHeight: 0,
						orientation: 1,
						orientationNormalized: false,
						downsampled: false
					});
					const image = await withCoreTimeout((signal) => this.fabric.FabricImage.fromURL(processed.source, {
						crossOrigin: "anonymous",
						signal
					}), this.options.imageLoadTimeoutMs, "FabricImage.fromURL", operationContext.signal, (lateImage) => lateImage.dispose());
					let imageAdopted = false;
					let previousScroll;
					try {
						this.assertCurrentLoad(sequence, operationContext.signal);
						const naturalWidth = Number(image.width) || 0;
						const naturalHeight = Number(image.height) || 0;
						if (!this.isInputRasterWithinBudget(naturalWidth, naturalHeight)) throw new CoreRuntimeError("[ImageEditor] Decoded image dimensions exceed the configured budget.");
						previousScroll = this.containerElement ? {
							left: this.containerElement.scrollLeft,
							top: this.containerElement.scrollTop
						} : null;
						await this.documentMutations.run({
							id: `core:load-image-transaction:${sequence}`,
							kind: "raster",
							operationId: coreOperationIds.commitLoadImage,
							conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
							signal: operationContext.signal,
							metadata: Object.freeze({
								sequence,
								downsampled: processed.downsampled,
								orientationNormalized: processed.orientationNormalized
							}),
							mutate: async (commitContext) => {
								this.assertCurrentLoad(sequence, commitContext.signal);
								const previousBaseImage = this.baseImage;
								if (previousBaseImage) {
									await this.plugins.notifyImageCleared(commitContext.signal);
									this.assertCurrentLoad(sequence, commitContext.signal);
								}
								const canvas = this.requireCanvasForImageLoad("loadImage");
								canvas.discardActiveObject();
								canvas.clear();
								canvas.backgroundColor = this.options.backgroundColor;
								const baseImage = markBaseImage(image);
								baseImage.set({
									originX: "left",
									originY: "top",
									selectable: false,
									evented: false
								});
								const layout = this.computeLayout(baseImage);
								this.setCanvasSize(layout.canvasWidth, layout.canvasHeight);
								baseImage.set({
									left: layout.imageLeft,
									top: layout.imageTop,
									scaleX: layout.imageScale,
									scaleY: layout.imageScale
								});
								baseImage.setCoords();
								canvas.add(baseImage);
								canvas.sendObjectToBack(baseImage);
								this.baseImage = baseImage;
								imageAdopted = true;
								this.imageLoaded = true;
								this.baseImageScale = layout.imageScale;
								this.imageMimeType = processed.mimeType;
								this.geometryRevision += 1;
								disposeReplacedBaseImage(previousBaseImage, baseImage, "image replacement");
								const imageInfo = this.getImageInfo();
								if (!imageInfo) throw new Error("Loaded image information is unavailable.");
								await this.plugins.notifyImageLoaded(imageInfo, commitContext.signal);
								this.assertCurrentLoad(sequence, commitContext.signal);
								return imageInfo;
							},
							validate: (imageInfo, commitContext) => {
								if (!isCoreImageInfo(imageInfo)) throw new Error("Loaded image information is malformed.");
								this.assertCurrentLoad(sequence, commitContext.signal);
							}
						});
					} catch (error) {
						if (!imageAdopted) try {
							disposeReplacedBaseImage(image, null, "failed image load");
						} catch (cleanupError) {
							throw new CoreRuntimeError("[ImageEditor] Image load failed and decoded image cleanup also failed.", { cause: Object.freeze([error, cleanupError]) });
						}
						throw error;
					}
					if (options.preserveScroll && previousScroll && this.containerElement) {
						this.containerElement.scrollLeft = previousScroll.left;
						this.containerElement.scrollTop = previousScroll.top;
					}
					this.updatePlaceholder();
				}, options.signal ? { signal: options.signal } : {});
			} catch (error) {
				if (!isLoadCancellation(error) && !this.initialImageLoadActive) this.reportError(error, "loadImage failed.");
				throw error;
			}
		}
		async loadImageFile(file, options = {}) {
			var _a;
			this.assertReady("load an image file");
			if (!file || Object.prototype.toString.call(file) !== "[object File]") throw new TypeError("[ImageEditor] loadImageFile expects a File.");
			if (![
				"image/png",
				"image/jpeg",
				"image/webp"
			].includes(file.type)) throw new TypeError("[ImageEditor] Image file MIME type must be PNG, JPEG, or WebP.");
			if (file.size === 0) throw new CoreRuntimeError("[ImageEditor] Image file is empty.", { code: "IMAGE_FILE_EMPTY" });
			if (file.size > this.options.maxInputBytes) throw new CoreRuntimeError("[ImageEditor] Image file exceeds maxInputBytes.");
			if ((_a = options.signal) === null || _a === void 0 ? void 0 : _a.aborted) throw loadAbortReason(options.signal, "Image file read was aborted.");
			await this.performImageLoad({ file }, options);
		}
		saveState() {
			this.assertReady("save state");
			return this.snapshots.stringify();
		}
		async loadFromState(input, options = {}) {
			this.assertReady("load state");
			try {
				const prepared = await this.snapshots.prepareForLoad(input, {
					...options.missingPluginPolicy ? { missingPluginPolicy: options.missingPluginPolicy } : {},
					...options.migrations ? { migrations: options.migrations } : {},
					...options.signal ? { signal: options.signal } : {}
				});
				const sequence = ++this.stateLoadSequence;
				await this.documentMutations.run({
					id: `core:load-state-transaction:${sequence}`,
					kind: "compound",
					operationId: coreOperationIds.loadState,
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					...options.signal ? { signal: options.signal } : {},
					metadata: Object.freeze({ sequence }),
					mutate: async (context) => {
						await this.snapshots.loadPrepared(prepared, {
							signal: context.signal,
							rollbackOnFailure: false
						});
						return Object.freeze({ schemaVersion: 3 });
					}
				});
				this.updatePlaceholder();
			} catch (error) {
				if (!isLoadCancellation(error)) this.reportError(error, "loadFromState failed.");
				throw error;
			}
		}
		exportImageBase64(options = {}) {
			return this.runExport(options);
		}
		async exportImageFile(options = {}) {
			const resolved = resolveExportOptions(options, this.options.exportDefaults);
			return dataUrlToFile(await this.runExport(resolved), exportFileName(resolved.fileName, resolved.format));
		}
		isImageLoaded() {
			return this.imageLoaded && this.baseImage !== null;
		}
		getImageInfo() {
			const image = this.baseImage;
			if (!image) return null;
			image.setCoords();
			const bounds = image.getBoundingRect();
			return Object.freeze({
				width: bounds.width,
				height: bounds.height,
				naturalWidth: Number(image.width) || 0,
				naturalHeight: Number(image.height) || 0,
				mimeType: this.imageMimeType,
				geometryRevision: this.geometryRevision
			});
		}
		getCanvas() {
			return this.canvas;
		}
		setLayoutMode(mode) {
			this.assertNotDisposed("set layout mode");
			if (!isLayoutMode(mode)) throw new TypeError("[ImageEditor] Layout mode must be \"fit\", \"cover\", or \"expand\".");
			this.layoutMode = mode;
			this.viewportCache.clear();
			this.emitRuntimeStatus();
		}
		resizeCanvas(width, height) {
			var _a;
			this.assertReady("resize the Canvas");
			if (!Number.isFinite(width) || width <= 0 || !Number.isFinite(height) || height <= 0) throw new TypeError("[ImageEditor] Canvas dimensions must be positive finite numbers.");
			this.setCanvasSize(width, height);
			(_a = this.canvas) === null || _a === void 0 || _a.renderAll();
		}
		resizeToContainer() {
			var _a, _b, _c, _d, _e, _f;
			this.assertReady("resize the Canvas to its container");
			this.viewportCache.clear();
			const scrollbarSize = measureScrollbarSize((_d = (_b = (_a = this.containerElement) === null || _a === void 0 ? void 0 : _a.ownerDocument) !== null && _b !== void 0 ? _b : (_c = this.canvasElement) === null || _c === void 0 ? void 0 : _c.ownerDocument) !== null && _d !== void 0 ? _d : null);
			const viewport = this.viewportCache.measure(this.containerElement, {
				width: this.options.canvasWidth,
				height: this.options.canvasHeight
			}, scrollbarSize);
			const image = this.baseImage;
			if (!image) {
				this.setCanvasSize(viewport.width, viewport.height);
				(_e = this.canvas) === null || _e === void 0 || _e.renderAll();
				return;
			}
			image.setCoords();
			const bounds = image.getBoundingRect();
			if (bounds.width <= viewport.width + .5 && bounds.height <= viewport.height + .5) this.setCanvasSize(Math.max(1, viewport.width - 1), Math.max(1, viewport.height - 1));
			else if (this.layoutMode === "fit" || this.layoutMode === "cover") {
				const size = computeScrollableCanvasSize(bounds.width, bounds.height, viewport, scrollbarSize);
				this.setCanvasSize(size.width, size.height);
			} else this.setCanvasSize(Math.max(viewport.width, Math.ceil(bounds.left + bounds.width)), Math.max(viewport.height, Math.ceil(bounds.top + bounds.height)));
			(_f = this.canvas) === null || _f === void 0 || _f.renderAll();
		}
		observeContainer(options = {}) {
			var _a;
			this.assertReady("observe the Canvas container");
			const container = this.containerElement;
			if (!container) throw new CoreRuntimeError("[ImageEditor] Canvas container is unavailable.");
			const ownerWindow = container.ownerDocument.defaultView;
			const ResizeObserverConstructor = (_a = ownerWindow === null || ownerWindow === void 0 ? void 0 : ownerWindow.ResizeObserver) !== null && _a !== void 0 ? _a : globalThis.ResizeObserver;
			if (typeof ResizeObserverConstructor !== "function") throw new CoreRuntimeError("[ImageEditor] ResizeObserver is unavailable.");
			let active = true;
			let frame = null;
			let scheduled = false;
			const resize = () => {
				if (!active || this.isDisposingOrDisposed()) return;
				try {
					this.resizeToContainer();
				} catch (error) {
					this.reportWarning(error, "Responsive Canvas resize failed.");
				}
			};
			const observer = new ResizeObserverConstructor(() => {
				if (scheduled) return;
				scheduled = true;
				if (ownerWindow === null || ownerWindow === void 0 ? void 0 : ownerWindow.requestAnimationFrame) frame = ownerWindow.requestAnimationFrame(() => {
					frame = null;
					scheduled = false;
					resize();
				});
				else queueMicrotask(() => {
					scheduled = false;
					resize();
				});
			});
			observer.observe(container);
			if (options.resizeImmediately !== false) resize();
			const subscription = Object.freeze({ dispose: () => {
				if (!active) return;
				active = false;
				this.responsiveSubscriptions.delete(subscription);
				observer.disconnect();
				if (frame !== null && (ownerWindow === null || ownerWindow === void 0 ? void 0 : ownerWindow.cancelAnimationFrame)) ownerWindow.cancelAnimationFrame(frame);
				frame = null;
				scheduled = false;
			} });
			this.responsiveSubscriptions.add(subscription);
			return subscription;
		}
		async relayout(options = {}) {
			var _a;
			this.assertReady("recompute the image layout");
			const mode = (_a = options.mode) !== null && _a !== void 0 ? _a : this.layoutMode;
			if (!isLayoutMode(mode)) throw new TypeError("[ImageEditor] Layout mode must be \"fit\", \"cover\", or \"expand\".");
			const image = this.baseImage;
			if (!image) {
				this.layoutMode = mode;
				this.resizeToContainer();
				this.emitRuntimeStatus();
				return;
			}
			const canvas = this.requireCanvas("recompute the image layout");
			const rollback = Object.freeze({
				left: image.left,
				top: image.top,
				scaleX: image.scaleX,
				scaleY: image.scaleY,
				canvasWidth: canvas.getWidth(),
				canvasHeight: canvas.getHeight(),
				baseImageScale: this.baseImageScale,
				layoutMode: this.layoutMode
			});
			const scroll = this.containerElement ? Object.freeze({
				left: this.containerElement.scrollLeft,
				top: this.containerElement.scrollTop
			}) : null;
			await this.geometry.run({
				id: `core:relayout:${++this.relayoutSequence}`,
				kind: "transform",
				operationId: coreOperationIds.relayout,
				metadata: Object.freeze({ mode }),
				mutateBase: () => {
					this.layoutMode = mode;
					this.viewportCache.clear();
					const layout = this.computeLayout(image);
					this.setCanvasSize(layout.canvasWidth, layout.canvasHeight);
					image.set({
						left: layout.imageLeft,
						top: layout.imageTop,
						scaleX: layout.imageScale,
						scaleY: layout.imageScale
					});
					image.setCoords();
					this.baseImageScale = layout.baseImageScale;
				},
				rollbackBase: () => {
					this.layoutMode = rollback.layoutMode;
					this.baseImageScale = rollback.baseImageScale;
					this.setCanvasSize(rollback.canvasWidth, rollback.canvasHeight);
					image.set({
						left: rollback.left,
						top: rollback.top,
						scaleX: rollback.scaleX,
						scaleY: rollback.scaleY
					});
					image.setCoords();
				}
			});
			if (options.preserveScroll && scroll && this.containerElement) {
				this.containerElement.scrollLeft = scroll.left;
				this.containerElement.scrollTop = scroll.top;
			}
			this.emitRuntimeStatus();
		}
		emergencyReset() {
			if (this.emergencyResetPromise) return this.emergencyResetPromise;
			if (this.lifecycle.current !== "faulted") return Promise.reject(new CoreRuntimeError(`[ImageEditor] emergencyReset() is available only while the editor is faulted.`, {
				code: "EMERGENCY_RESET_NOT_ALLOWED",
				behavior: "lifecycle"
			}));
			const reset = this.performEmergencyReset();
			this.emergencyResetPromise = reset;
			reset.then(() => {
				if (this.emergencyResetPromise === reset) this.emergencyResetPromise = null;
			}, () => {
				if (this.emergencyResetPromise === reset) this.emergencyResetPromise = null;
			});
			return reset;
		}
		async forceDispose() {
			if (this.lifecycle.current === "disposed") return;
			if (this.lifecycle.current !== "faulted") throw new CoreRuntimeError("[ImageEditor] forceDispose() is available only while the editor is faulted.", {
				code: "FORCE_DISPOSE_NOT_ALLOWED",
				behavior: "lifecycle"
			});
			try {
				await this.disposeAsync();
			} catch (error) {
				this.recordDiagnostic(error, "Forced disposal completed with cleanup failures.");
			}
		}
		dispose() {
			if (this.lifecycle.current === "disposed" || this.lifecycle.current === "disposing") return;
			if (this.initializationCompletion || this.installationPlan.length > 0 || this.geometry.isRunning || this.documentMutations.isRunning || this.plugins.hasRunningOperations()) {
				this.observeDetachedDisposal(this.disposeAsync());
				return;
			}
			if (!this.lifecycle.beginDisposal()) return;
			const completion = createDisposalCompletion();
			this.disposePromise = completion.promise;
			this.emitRuntimeStatus();
			const errors = [];
			for (const cleanup of [
				() => this.disposeResponsiveSubscriptions(),
				() => this.plugins.disposeSync(),
				() => this.geometry.disposeSync(),
				() => this.documentMutations.disposeSync(),
				() => this.exportContributors.dispose(),
				() => this.snapshots.dispose(),
				() => this.mementos.dispose(),
				() => this.transientObjects.dispose(),
				() => this.externalObjects.dispose(),
				() => this.objectProperties.dispose(),
				() => this.slices.dispose()
			]) try {
				cleanup();
			} catch (error) {
				errors.push(error);
			}
			const canvas = this.canvas;
			try {
				this.clearRuntimeReferences();
			} catch (error) {
				errors.push(error);
			}
			let canvasDispose;
			if (canvas) try {
				canvasDispose = canvas.dispose();
			} catch (error) {
				errors.push(error);
			}
			if (canvasDispose && typeof canvasDispose.then === "function") {
				const disposal = Promise.resolve(canvasDispose).then(() => this.completeDisposal(errors, "Core disposal"), (error) => {
					errors.push(error);
					this.completeDisposal(errors, "Core disposal");
				});
				completion.resolve(disposal);
				this.observeDetachedDisposal(completion.promise);
				return;
			}
			try {
				this.completeDisposal(errors, "Core disposal");
				completion.resolve();
			} catch (error) {
				completion.reject(error);
				completion.promise.catch(() => void 0);
				this.recordDiagnostic(error, "Synchronous Core disposal completed with failures.");
				this.reportError(error, "Synchronous Core disposal completed with failures.");
				throw error;
			}
		}
		disposeAsync() {
			var _a;
			if (this.disposePromise) return this.disposePromise;
			if (this.lifecycle.current === "disposed") return Promise.resolve();
			if (this.initializationCompletion) {
				this.disposePromise = this.initializationCompletion.then(async () => {
					if (!this.lifecycle.beginDisposal()) return;
					this.emitRuntimeStatus();
					await this.performDisposeAsync();
				});
				return this.disposePromise;
			}
			if (!this.lifecycle.beginDisposal()) return (_a = this.disposePromise) !== null && _a !== void 0 ? _a : Promise.resolve();
			const completion = createDisposalCompletion();
			this.disposePromise = completion.promise;
			this.emitRuntimeStatus();
			completion.resolve(this.performDisposeAsync());
			return this.disposePromise;
		}
		async performEmergencyReset() {
			const failures = [];
			const abortReason = new DOMException("Core emergency reset aborted active work.", "AbortError");
			await this.runEmergencyStep(failures, "Responsive subscription cleanup failed during emergency reset.", () => this.disposeResponsiveSubscriptions());
			await Promise.all([
				this.runEmergencyStep(failures, "Operation abort failed during emergency reset.", () => this.plugins.abortOperationsForHost(abortReason)),
				this.runEmergencyStep(failures, "Document mutation abort failed during emergency reset.", () => this.documentMutations.abortActive(abortReason)),
				this.runEmergencyStep(failures, "Geometry mutation abort failed during emergency reset.", () => this.geometry.abortActive(abortReason))
			]);
			await this.runEmergencyStep(failures, "Tool exit failed during emergency reset.", () => this.plugins.exitActiveToolForHost());
			const canvas = this.canvas;
			if (canvas) await this.runEmergencyStep(failures, "Canvas disposal failed during emergency reset.", () => canvas.dispose());
			this.clearRuntimeReferences();
			await this.runEmergencyStep(failures, "Plugin scope disposal failed during emergency reset.", () => this.plugins.dispose());
			await this.runEmergencyStep(failures, "Snapshot reset failed during emergency reset.", () => this.snapshots.reset());
			await this.runEmergencyStep(failures, "Memento reset failed during emergency reset.", () => this.mementos.reset());
			await this.runEmergencyStep(failures, "Document mutation reset failed during emergency reset.", () => this.documentMutations.reset());
			await this.runEmergencyStep(failures, "Geometry mutation reset failed during emergency reset.", () => this.geometry.reset());
			this.geometryRevision = 0;
			this.loadSequence = 0;
			this.latestLoadSequence = 0;
			this.stateLoadSequence = 0;
			this.layoutMode = this.options.layoutMode;
			this.disposePromise = null;
			if (failures.length > 0) {
				const failure = new CoreRuntimeError(`[ImageEditor] Emergency reset cleanup failed in ${failures.length} step(s).`, {
					code: "EMERGENCY_RESET_CLEANUP_ERROR",
					cause: Object.freeze([...failures]),
					behavior: "lifecycle"
				});
				await this.failEmergencyReset(failure);
			}
			try {
				await this.replayInstallationPlan();
			} catch (error) {
				this.recordDiagnostic(error, "Plugin replay failed during emergency reset.");
				await this.failEmergencyReset(error);
			}
			this.lifecycle.recoverFault();
			this.emitRuntimeStatus();
		}
		async runEmergencyStep(failures, message, task) {
			try {
				await task();
			} catch (error) {
				failures.push(error);
				this.recordDiagnostic(error, message);
			}
		}
		async failEmergencyReset(cause) {
			await this.disposeAfterEmergencyFailure();
			throw new EmergencyResetError(this.getDiagnostics(), cause);
		}
		async disposeAfterEmergencyFailure() {
			if (!this.lifecycle.beginDisposal()) return;
			this.emitRuntimeStatus();
			const cleanupSteps = [
				["Responsive subscription cleanup failed after emergency reset.", () => this.disposeResponsiveSubscriptions()],
				["Plugin cleanup failed after emergency reset.", () => this.plugins.dispose()],
				["Geometry cleanup failed after emergency reset.", () => this.geometry.dispose()],
				["Document mutation cleanup failed after emergency reset.", () => this.documentMutations.dispose()],
				["Snapshot cleanup failed after emergency reset.", () => this.snapshots.dispose()],
				["Export registry cleanup failed after emergency reset.", () => this.exportContributors.dispose()],
				["Memento cleanup failed after emergency reset.", () => this.mementos.dispose()],
				["Transient registry cleanup failed after emergency reset.", () => this.transientObjects.dispose()],
				["External object registry cleanup failed after emergency reset.", () => this.externalObjects.dispose()],
				["Object property registry cleanup failed after emergency reset.", () => this.objectProperties.dispose()],
				["State Slice cleanup failed after emergency reset.", () => this.slices.dispose()]
			];
			for (const [message, cleanup] of cleanupSteps) try {
				await cleanup();
			} catch (error) {
				this.recordDiagnostic(error, message);
			}
			this.clearRuntimeReferences();
			this.lifecycle.completeDisposal();
			this.clearPluginApiHandles();
			this.emitRuntimeStatus();
			this.statusListeners.clear();
		}
		createPluginManager() {
			const manager = new PluginManager({
				warningSink: (warning) => this.reportWarning(warning.cause, warning.message),
				errorSink: (error) => this.reportError(error, "Plugin lifecycle failed."),
				activitySink: () => this.emitRuntimeStatus(),
				hostCapabilities: [
					{
						token: CORE_ENVIRONMENT_CAPABILITY,
						implementation: this.createEnvironmentPort()
					},
					{
						token: CORE_STATUS_CAPABILITY,
						implementation: this.createStatusPort()
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						implementation: this.createDiagnosticsPort()
					},
					{
						token: CORE_PRESENTATION_CAPABILITY,
						implementation: this.createPresentationPort()
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						implementation: this.createFabricRuntimePort(),
						requiredPermission: "fabric:objects"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						implementation: this.createCanvasReadPort(),
						requiredPermission: "fabric:canvas-read"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						implementation: this.createBaseImageReadPort()
					},
					{
						token: BASE_IMAGE_INFO_CAPABILITY,
						implementation: this.createBaseImageInfoPort()
					},
					{
						token: IMAGE_RESOURCE_POLICY_CAPABILITY,
						implementation: this.createImageResourcePolicyPort()
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						implementation: this.createRenderRequestPort()
					},
					{
						token: CANVAS_RESIZE_CAPABILITY,
						implementation: this.createCanvasResizePort()
					},
					{
						token: RASTER_MUTATION_CAPABILITY,
						implementation: this.createRasterMutationPort(),
						requiredPermission: "core:raster-mutation"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						implementation: this.createSnapshotRegistrationPort()
					},
					{
						token: MEMENTO_HISTORY_CAPABILITY,
						implementation: this.createMementoHistoryPort()
					},
					{
						token: GEOMETRY_MUTATION_CAPABILITY,
						implementation: this.geometry,
						requiredPermission: "core:geometry-participant"
					},
					{
						token: DOCUMENT_MUTATION_CAPABILITY,
						implementation: this.documentMutations
					},
					{
						token: EXPORT_CONTRIBUTION_CAPABILITY,
						implementation: this.exportContributors,
						requiredPermission: "core:export-contributor"
					}
				]
			});
			manager.registerHostOperation({
				id: coreOperationIds.loadImage,
				mode: "busy",
				conflictDomains: ["image-decode"],
				reentrancy: "replace"
			});
			manager.registerHostOperation({
				id: coreOperationIds.commitLoadImage,
				mode: "mutation",
				conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
				reentrancy: "queue"
			});
			manager.registerHostOperation({
				id: coreOperationIds.loadState,
				mode: "mutation",
				conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
				reentrancy: "reject"
			});
			manager.registerHostOperation({
				id: coreOperationIds.export,
				mode: "read",
				conflictDomains: [
					"document",
					"base-image",
					"overlay",
					"export",
					"state"
				],
				reentrancy: "queue"
			});
			manager.registerHostOperation({
				id: coreOperationIds.relayout,
				mode: "mutation",
				conflictDomains: [
					"document",
					"base-image",
					"geometry",
					"overlay",
					"selection",
					"state"
				],
				reentrancy: "replace"
			});
			return manager;
		}
		async rollbackInitialization(failure, pluginInitializationStarted, pluginInitializationCompleted) {
			const cleanupErrors = this.getInitializationCleanupErrors(failure);
			const canvas = this.canvas;
			if (pluginInitializationCompleted) try {
				await this.plugins.dispose();
			} catch (error) {
				cleanupErrors.push(error);
			}
			this.clearRuntimeReferences();
			if (canvas) try {
				await canvas.dispose();
			} catch (error) {
				cleanupErrors.push(error);
			}
			if (pluginInitializationStarted && cleanupErrors.length === 0) try {
				await this.replayInstallationPlan();
			} catch (error) {
				cleanupErrors.push(error);
			}
			return Object.freeze(cleanupErrors);
		}
		getInitializationCleanupErrors(failure) {
			return failure instanceof PluginLifecycleError ? [...failure.cleanupErrors] : [];
		}
		async replayInstallationPlan() {
			var _a, _b;
			const manager = this.createPluginManager();
			try {
				for (const planned of this.installationPlan) manager.installSync(planned.definition);
				const replayedApis = /* @__PURE__ */ new Map();
				for (const pluginId of this.pluginApiHandles.keys()) {
					const api = manager.getById(pluginId);
					if (!isProxyablePluginApi(api)) throw new CoreRuntimeError(`[ImageEditor] Replayed Plugin "${pluginId}" did not return a stable object API.`, {
						code: "PLUGIN_API_REPLAY_INCOMPATIBLE",
						behavior: "lifecycle"
					});
					replayedApis.set(pluginId, api);
				}
				for (const [pluginId, api] of replayedApis) (_a = this.pluginApiHandles.get(pluginId)) === null || _a === void 0 || _a.handle.assertCompatible(api);
				for (const [pluginId, api] of replayedApis) (_b = this.pluginApiHandles.get(pluginId)) === null || _b === void 0 || _b.handle.update(api);
			} catch (error) {
				await manager.dispose().catch(() => void 0);
				throw error;
			}
			this.plugins = manager;
		}
		publishPluginApi(pluginId, api) {
			if (!isProxyablePluginApi(api)) return api;
			const existing = this.pluginApiHandles.get(pluginId);
			if (existing) {
				existing.handle.update(api);
				return existing.handle.api;
			}
			const lifecycle = this.lifecycle;
			const handle = new StablePluginApiHandle(pluginId, api, (operation) => {
				if (lifecycle.current !== "disposing") lifecycle.assertAvailable(operation);
			});
			this.pluginApiHandles.set(pluginId, Object.freeze({ handle }));
			return handle.api;
		}
		clearPluginApiHandles() {
			for (const { handle } of this.pluginApiHandles.values()) handle.clear();
		}
		createEnvironmentPort() {
			return Object.freeze({
				options: this.options,
				isDisposed: () => this.isDisposingOrDisposed(),
				reportWarning: (error, message) => this.reportWarning(error, message),
				reportError: (error, message) => this.reportError(error, message)
			});
		}
		createStatusPort() {
			return Object.freeze({ isDisposed: () => this.isDisposingOrDisposed() });
		}
		createDiagnosticsPort() {
			return Object.freeze({
				reportWarning: (error, message) => this.reportWarning(error, message),
				reportError: (error, message) => this.reportError(error, message)
			});
		}
		createPresentationPort() {
			const resolveLayoutMode = () => this.layoutMode;
			return Object.freeze({
				backgroundColor: this.options.backgroundColor,
				get layoutMode() {
					return resolveLayoutMode();
				}
			});
		}
		createFabricRuntimePort() {
			return Object.freeze({ fabric: this.fabric });
		}
		createCanvasReadPort() {
			return Object.freeze({
				getCanvas: () => this.canvas,
				requireCanvas: (operation) => this.requireCanvasForPlugin(operation)
			});
		}
		createBaseImageReadPort() {
			return Object.freeze({
				getBaseImage: () => this.baseImage,
				...this.createBaseImageInfoPort()
			});
		}
		createBaseImageInfoPort() {
			return Object.freeze({
				getBaseImageScale: () => this.baseImageScale,
				getGeometryRevision: () => this.geometryRevision,
				getCanvasSize: () => {
					var _a, _b, _c, _d;
					return Object.freeze({
						width: (_b = (_a = this.canvas) === null || _a === void 0 ? void 0 : _a.getWidth()) !== null && _b !== void 0 ? _b : 0,
						height: (_d = (_c = this.canvas) === null || _c === void 0 ? void 0 : _c.getHeight()) !== null && _d !== void 0 ? _d : 0
					});
				},
				getImageInfo: () => this.getImageInfo(),
				isImageLoaded: () => this.isImageLoaded()
			});
		}
		createImageResourcePolicyPort() {
			return Object.freeze({ getImageResourcePolicy: () => Object.freeze({
				maxInputBytes: this.options.maxInputBytes,
				maxInputPixels: this.options.maxInputPixels,
				imageLoadTimeoutMs: this.options.imageLoadTimeoutMs,
				maxExportPixels: this.options.maxExportPixels,
				maxExportDimension: this.options.maxExportDimension
			}) });
		}
		createRenderRequestPort() {
			return Object.freeze({ requestRender: () => this.requestRender() });
		}
		createCanvasResizePort() {
			return Object.freeze({ resizeCanvas: (width, height) => this.setCanvasSize(width, height) });
		}
		createRasterMutationPort() {
			return Object.freeze({ replaceBaseImage: (context, image, replacementOptions) => {
				var _a;
				this.documentMutations.assertContextActive(context);
				const canvas = this.requireCanvasForPlugin("replace the base image");
				if (this.baseImage && this.baseImage !== image) canvas.remove(this.baseImage);
				markBaseImage(image);
				if (!canvas.getObjects().includes(image)) canvas.add(image);
				canvas.sendObjectToBack(image);
				this.baseImage = image;
				this.imageLoaded = true;
				this.baseImageScale = positiveFinite(replacementOptions === null || replacementOptions === void 0 ? void 0 : replacementOptions.baseScale, 1);
				this.imageMimeType = (_a = replacementOptions === null || replacementOptions === void 0 ? void 0 : replacementOptions.mimeType) !== null && _a !== void 0 ? _a : this.imageMimeType;
				this.geometryRevision += 1;
				this.updatePlaceholder();
			} });
		}
		createSnapshotRegistrationPort() {
			return Object.freeze({
				registerSlice: (definition) => this.slices.register(definition),
				registerObjectProperties: (registration) => this.objectProperties.register(registration),
				registerTransientObject: (owner, predicate) => this.transientObjects.register(owner, predicate),
				registerExternalObject: (owner, predicate) => this.externalObjects.register(owner, predicate)
			});
		}
		createMementoHistoryPort() {
			return Object.freeze({
				captureMemento: () => this.mementos.capture(),
				restoreMemento: (memento, options) => this.mementos.restore(memento, options),
				registerHistoryProvider: (owner, provider) => this.history.register(owner, provider),
				reportFatal: (error) => this.enterFaulted(error)
			});
		}
		computeLayout(image) {
			var _a, _b;
			const scrollbarSize = measureScrollbarSize((_b = (_a = this.containerElement) === null || _a === void 0 ? void 0 : _a.ownerDocument) !== null && _b !== void 0 ? _b : null);
			const viewport = this.viewportCache.measure(this.containerElement, {
				width: this.options.canvasWidth,
				height: this.options.canvasHeight
			}, scrollbarSize);
			const strategy = selectLayoutStrategy(this.layoutMode);
			const width = Number(image.width) || 0;
			const height = Number(image.height) || 0;
			if (strategy === "fit") return computeFitLayout(width, height, this.options.canvasWidth, this.options.canvasHeight, viewport);
			if (strategy === "cover") return computeCoverLayout(width, height, this.options.canvasWidth, this.options.canvasHeight, viewport, scrollbarSize);
			return computeExpandLayout(width, height, viewport);
		}
		captureGeometry() {
			const canvas = this.requireCanvas("capture base-image geometry");
			const image = this.baseImage;
			if (!image) return Object.freeze({
				matrix: IDENTITY_AFFINE_MATRIX,
				boundingBox: Object.freeze({
					left: 0,
					top: 0,
					width: 0,
					height: 0
				}),
				canvasWidth: canvas.getWidth(),
				canvasHeight: canvas.getHeight(),
				revision: this.geometryRevision
			});
			image.setCoords();
			const bounds = image.getBoundingRect();
			return Object.freeze({
				matrix: toAffineMatrix(image.calcTransformMatrix()),
				boundingBox: Object.freeze({
					left: bounds.left,
					top: bounds.top,
					width: bounds.width,
					height: bounds.height
				}),
				canvasWidth: canvas.getWidth(),
				canvasHeight: canvas.getHeight(),
				revision: this.geometryRevision
			});
		}
		finalizeBaseImageGeometry() {
			var _a, _b, _c, _d, _e, _f;
			const image = this.baseImage;
			const canvas = this.canvas;
			if (!image || !canvas) return;
			image.setCoords();
			const bounds = image.getBoundingRect();
			const scrollbarSize = measureScrollbarSize((_d = (_b = (_a = this.containerElement) === null || _a === void 0 ? void 0 : _a.ownerDocument) !== null && _b !== void 0 ? _b : (_c = this.canvasElement) === null || _c === void 0 ? void 0 : _c.ownerDocument) !== null && _d !== void 0 ? _d : null);
			const viewport = this.viewportCache.measure(this.containerElement, {
				width: this.options.canvasWidth,
				height: this.options.canvasHeight
			}, scrollbarSize);
			if (bounds.width <= viewport.width + .5 && bounds.height <= viewport.height + .5) this.setCanvasSize(Math.max(1, viewport.width - 1), Math.max(1, viewport.height - 1));
			else if (this.layoutMode === "fit" || this.layoutMode === "cover") {
				const size = computeScrollableCanvasSize(bounds.width, bounds.height, viewport, scrollbarSize);
				this.setCanvasSize(size.width, size.height);
			} else this.setCanvasSize(Math.max(viewport.width, Math.ceil(bounds.width)), Math.max(viewport.height, Math.ceil(bounds.height)));
			image.set({
				left: ((_e = image.left) !== null && _e !== void 0 ? _e : 0) - bounds.left,
				top: ((_f = image.top) !== null && _f !== void 0 ? _f : 0) - bounds.top
			});
			image.setCoords();
			canvas.sendObjectToBack(image);
			canvas.renderAll();
		}
		setCanvasSize(width, height) {
			if (!this.canvas) return;
			const nextWidth = Math.max(1, Math.ceil(width));
			const nextHeight = Math.max(1, Math.ceil(height));
			this.assertRasterBudget(nextWidth, nextHeight, this.canvas.getRetinaScaling());
			applyCanvasDimensions(this.canvas, nextWidth, nextHeight, this.containerElement);
		}
		isInputRasterWithinBudget(width, height) {
			return isRasterAllocationWithinBudget(width, height, {
				maxDimension: this.options.maxExportDimension,
				maxPixels: Math.min(this.options.maxInputPixels, this.options.maxExportPixels)
			});
		}
		assertRasterBudget(width, height, multiplier = 1) {
			if (!isRasterAllocationWithinBudget(width, height, {
				maxDimension: this.options.maxExportDimension,
				maxPixels: this.options.maxExportPixels
			}, multiplier)) throw new CoreRuntimeError("[ImageEditor] Dimensions exceed the configured budget.");
		}
		async runExport(options) {
			var _a;
			this.assertReady("export an image");
			const resolved = resolveExportOptions(options, this.options.exportDefaults);
			const operation = this.plugins.beginOperationForHost(coreOperationIds.export);
			try {
				const canvas = this.requireCanvas("exportImageBase64");
				const multiplier = resolved.multiplier;
				const format = resolved.format;
				const quality = resolved.quality;
				let left = 0;
				let top = 0;
				let width = canvas.getWidth();
				let height = canvas.getHeight();
				if (resolved.area === "image") {
					if (!this.baseImage) throw new CoreRuntimeError("[ImageEditor] No image is loaded.");
					this.baseImage.setCoords();
					const bounds = this.baseImage.getBoundingRect();
					left = bounds.left;
					top = bounds.top;
					width = bounds.width;
					height = bounds.height;
				}
				this.assertRasterBudget(width, height, multiplier);
				this.assertRasterBudget(canvas.getWidth(), canvas.getHeight());
				const exportElement = (_a = this.canvasElement) === null || _a === void 0 ? void 0 : _a.ownerDocument.createElement("canvas");
				if (!exportElement) throw new CoreRuntimeError("[ImageEditor] Export requires an initialized Canvas.");
				const exportCanvas = new this.fabric.StaticCanvas(exportElement, {
					width: canvas.getWidth(),
					height: canvas.getHeight(),
					backgroundColor: rasterBackground(format, this.options.backgroundColor),
					enableRetinaScaling: false,
					renderOnAddRemove: false
				});
				try {
					if (this.baseImage) {
						const clonedBaseImage = await this.baseImage.clone();
						Reflect.set(clonedBaseImage, "editorObjectKind", "baseImage");
						exportCanvas.add(clonedBaseImage);
						exportCanvas.sendObjectToBack(clonedBaseImage);
					}
					await this.exportContributors.render({
						canvas: exportCanvas,
						options: resolved
					});
					exportCanvas.renderAll();
					const dataUrl = exportCanvas.toDataURL({
						format,
						quality,
						multiplier,
						left,
						top,
						width,
						height
					});
					inspectRasterOutput(dataUrl, `image/${format}`);
					return dataUrl;
				} finally {
					await exportCanvas.dispose();
				}
			} finally {
				await operation.dispose();
			}
		}
		async emitDocumentCommitted(descriptor) {
			var _a, _b, _c, _d;
			if (descriptor.kind === "geometry") {
				await ((_a = this.plugins) === null || _a === void 0 ? void 0 : _a.emitCommitted("geometry:committed", descriptor.result));
				return;
			}
			if (descriptor.operationId === coreOperationIds.commitLoadImage && isCoreImageInfo(descriptor.result)) {
				await ((_b = this.plugins) === null || _b === void 0 ? void 0 : _b.emitCommitted("image:loaded", descriptor.result));
				return;
			}
			if (descriptor.operationId === coreOperationIds.loadState) {
				await ((_c = this.plugins) === null || _c === void 0 ? void 0 : _c.emitCommitted("state:loaded", { schemaVersion: 3 }));
				return;
			}
			await ((_d = this.plugins) === null || _d === void 0 ? void 0 : _d.emitCommitted("document:committed", descriptor));
		}
		assertCurrentLoad(sequence, signal) {
			if (signal.aborted) throw loadAbortReason(signal, "Image load was aborted.");
			if (sequence !== this.latestLoadSequence) throw loadAbortError("Image load result is stale.");
		}
		requireCanvas(operation) {
			this.assertReady(operation);
			if (!this.canvas) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} without Canvas.`);
			return this.canvas;
		}
		requireCanvasForImageLoad(operation) {
			if (!this.initialImageLoadActive || this.lifecycle.current !== "initializing") return this.requireCanvas(operation);
			if (!this.canvas) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} without Canvas.`);
			return this.canvas;
		}
		requireCanvasForPlugin(operation) {
			if (this.lifecycle.current !== "initializing") this.lifecycle.assertOperational(operation);
			if (!this.canvas) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} without Canvas.`);
			return this.canvas;
		}
		requestRender() {
			var _a;
			if (this.lifecycle.current !== "disposed") (_a = this.canvas) === null || _a === void 0 || _a.requestRenderAll();
		}
		updatePlaceholder() {
			if (this.placeholderElement) this.placeholderElement.hidden = this.baseImage !== null;
		}
		reportWarning(error, message) {
			reportSafely(this.options.onWarning, error, message, console.warn);
		}
		reportError(error, message) {
			reportSafely(this.options.onError, error, message, console.error);
		}
		emitRuntimeStatus() {
			if (this.statusListeners.size === 0) return;
			const status = this.getRuntimeStatus();
			const previous = this.lastRuntimeStatus;
			if (previous && previous.lifecycle === status.lifecycle && previous.initialized === status.initialized && previous.imageLoaded === status.imageLoaded && previous.busy === status.busy && previous.activeToolId === status.activeToolId && previous.layoutMode === status.layoutMode && previous.geometryRevision === status.geometryRevision) return;
			this.lastRuntimeStatus = status;
			for (const listener of [...this.statusListeners]) this.invokeStatusListener(listener, status);
		}
		invokeStatusListener(listener, status) {
			try {
				listener(status);
			} catch (error) {
				this.reportWarning(error, "Runtime status listener failed.");
			}
		}
		enterFaulted(error) {
			const state = this.lifecycle.current;
			if (state === "disposed" || state === "disposing") return;
			if (state === "initialized") this.lifecycle.failRuntime();
			else if (state !== "faulted") {
				this.recordDiagnostic(error, `A fatal error occurred while Core was ${state}.`);
				return;
			}
			this.plugins.suspendOperationsForHost(new EditorFaultedError("run an operation")).catch((suspensionError) => {
				this.recordDiagnostic(suspensionError, "Faulted operation suspension failed.");
			});
			this.recordDiagnostic(error);
			this.reportError(error, "Core entered the faulted lifecycle state.");
			this.emitRuntimeStatus();
		}
		recordDiagnostic(error, message) {
			const classification = classifyCoreError(error);
			let errorCode;
			if (error && typeof error === "object") try {
				errorCode = Reflect.get(error, "code");
			} catch {
				errorCode = void 0;
			}
			const code = typeof errorCode === "string" ? errorCode : "UNCLASSIFIED_CORE_ERROR";
			const diagnostic = Object.freeze({
				...classification,
				timestamp: Date.now(),
				code,
				message: message !== null && message !== void 0 ? message : error instanceof Error ? error.message : String(error),
				cause: error instanceof CoreRuntimeError && error.cause !== void 0 ? error.cause : error
			});
			this.diagnostics.push(diagnostic);
			if (this.diagnostics.length > MAX_RETAINED_DIAGNOSTICS) this.diagnostics.splice(0, this.diagnostics.length - MAX_RETAINED_DIAGNOSTICS);
			return diagnostic;
		}
		assertReady(operation) {
			this.lifecycle.assertOperational(operation);
			if (!this.canvas) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} without Canvas.`);
		}
		assertDocumentMutationOperational(operation) {
			if (this.initialImageLoadActive && this.lifecycle.current === "initializing") return;
			this.lifecycle.assertOperational(operation);
		}
		assertNotDisposed(operation) {
			this.lifecycle.assertAvailable(operation);
		}
		isDisposingOrDisposed() {
			return this.lifecycle.current === "disposing" || this.lifecycle.current === "disposed";
		}
		clearRuntimeReferences() {
			this.canvas = null;
			this.canvasElement = null;
			this.containerElement = null;
			this.placeholderElement = null;
			this.baseImage = null;
			this.imageLoaded = false;
			this.imageMimeType = null;
			this.baseImageScale = 1;
			this.viewportCache.clear();
		}
		async performDisposeAsync() {
			const errors = [];
			for (const cleanup of [
				() => this.disposeResponsiveSubscriptions(),
				() => this.geometry.dispose(),
				() => this.documentMutations.dispose(),
				() => this.plugins.dispose(),
				() => this.snapshots.dispose(),
				() => this.exportContributors.dispose(),
				() => this.mementos.dispose(),
				() => this.transientObjects.dispose(),
				() => this.externalObjects.dispose(),
				() => this.objectProperties.dispose(),
				() => this.slices.dispose()
			]) try {
				await Promise.resolve(cleanup());
			} catch (error) {
				errors.push(error);
			}
			const canvas = this.canvas;
			try {
				this.clearRuntimeReferences();
			} catch (error) {
				errors.push(error);
			}
			if (canvas) try {
				await canvas.dispose();
			} catch (error) {
				errors.push(error);
			}
			this.completeDisposal(errors, "Async disposal");
		}
		completeDisposal(errors, label) {
			this.lifecycle.completeDisposal();
			this.clearPluginApiHandles();
			this.emitRuntimeStatus();
			this.statusListeners.clear();
			if (errors.length > 0) throw new CoreRuntimeError(`[ImageEditor] ${label} completed with ${errors.length} cleanup error(s).`, {
				code: "CORE_DISPOSE_ERROR",
				cause: Object.freeze(errors)
			});
		}
		disposeResponsiveSubscriptions() {
			for (const subscription of [...this.responsiveSubscriptions]) subscription.dispose();
			this.responsiveSubscriptions.clear();
		}
		observeDetachedDisposal(disposal) {
			disposal.catch((error) => {
				this.recordDiagnostic(error, "Detached Core disposal completed with cleanup failures.");
				this.reportError(error, "Detached Core disposal completed with cleanup failures.");
			});
		}
	};

// dist/esm/sdk/visible-raster-bake.js
	const VISIBLE_RASTER_BAKE_CAPABILITY = createCapabilityToken("raster:visible-bake", "1.0.0");

// dist/esm/sdk/plugin-definition.js
	function definePlugin(definition) {
		if (typeof definition !== "object" || definition === null) throw new InvalidPluginDefinitionError("Plugin definition must be an object.");
		if (!isPluginRef(definition.ref)) throw new InvalidPluginDefinitionError("Plugin definition must use a PluginRef created by definePluginRef().");
		if (typeof definition.setup !== "function") throw new InvalidPluginDefinitionError(`Plugin "${definition.ref.id}" must define setup().`, definition.ref.id);
		if (definition.setupMode !== "sync") throw new InvalidPluginDefinitionError(`Plugin "${definition.ref.id}" must declare setupMode "sync" for the public SDK.`, definition.ref.id);
		const manifest = validatePluginManifest(definition.ref, definition.manifest);
		return markCanonicalPluginDefinition(Object.freeze({
			...definition,
			manifest
		}));
	}

// dist/esm/utils/abortable-promise.js
	function settleAbortable(task, signal, disposeLateResult) {
		return new Promise((resolve, reject) => {
			let settled = false;
			const finish = (body) => {
				if (settled) return;
				settled = true;
				signal.removeEventListener("abort", abort);
				body();
			};
			const abort = () => finish(() => {
				var _a;
				return reject((_a = signal.reason) !== null && _a !== void 0 ? _a : new DOMException("The asynchronous task was aborted.", "AbortError"));
			});
			signal.addEventListener("abort", abort, { once: true });
			if (signal.aborted) abort();
			task.then((value) => {
				if (settled) {
					try {
						disposeLateResult === null || disposeLateResult === void 0 || disposeLateResult(value);
					} catch {}
					return;
				}
				finish(() => resolve(value));
			}, (error) => finish(() => reject(error)));
		});
	}

// dist/esm/fabric/fabric-transform-delta.js
	function isFiniteTransformMatrix(matrix) {
		return matrix.length === 6 && matrix.every((value) => Number.isFinite(value));
	}
	function isApproximatelyIdentityTransform(matrix, epsilon = 1e-10) {
		const identity = [
			1,
			0,
			0,
			1,
			0,
			0
		];
		return matrix.length === identity.length && matrix.every((value, index) => Math.abs(value - identity[index]) <= epsilon);
	}
	function deltaHasReflection(delta) {
		if (!isFiniteTransformMatrix(delta)) return false;
		const [a, b, c, d] = delta;
		return a * d - b * c < 0;
	}
	function transformPointByMatrix(point, matrix, fabricUtil) {
		const [a, b, c, d, e, f] = matrix;
		return new fabricUtil.Point(a * point.x + c * point.y + e, b * point.x + d * point.y + f);
	}
	function stripReflectionFromDelta(delta, fabricUtil) {
		if (!deltaHasReflection(delta)) return delta;
		const flipXCandidate = fabricUtil.multiplyTransformMatrices(delta, [
			-1,
			0,
			0,
			1,
			0,
			0
		]);
		const flipYCandidate = fabricUtil.multiplyTransformMatrices(delta, [
			1,
			0,
			0,
			-1,
			0,
			0
		]);
		const normalizedAngleMagnitude = (matrix) => {
			try {
				const angle = fabricUtil.qrDecompose(matrix).angle;
				return Number.isFinite(angle) ? Math.abs((angle % 360 + 540) % 360 - 180) : Number.POSITIVE_INFINITY;
			} catch {
				return Number.POSITIVE_INFINITY;
			}
		};
		return normalizedAngleMagnitude(flipYCandidate) < normalizedAngleMagnitude(flipXCandidate) ? flipYCandidate : flipXCandidate;
	}
	function applyDeltaToObject(object, fullDelta, context) {
		var _a;
		if (!isFiniteTransformMatrix(fullDelta) || isApproximatelyIdentityTransform(fullDelta)) return;
		const { fabricUtil } = context;
		object.setCoords();
		const previousTransform = {
			angle: object.angle,
			scaleX: object.scaleX,
			scaleY: object.scaleY,
			skewX: object.skewX,
			skewY: object.skewY,
			flipX: object.flipX,
			flipY: object.flipY
		};
		const originalCenter = object.getCenterPoint();
		const targetCenter = transformPointByMatrix(originalCenter, fullDelta, fabricUtil);
		const orientationDelta = context.preserveReadableText ? stripReflectionFromDelta(fullDelta, fabricUtil) : fullDelta;
		let restoreCenter = originalCenter;
		let committed = false;
		try {
			const nextMatrix = fabricUtil.multiplyTransformMatrices(orientationDelta, object.calcTransformMatrix());
			if (!isFiniteTransformMatrix(nextMatrix)) return;
			const decomposed = fabricUtil.qrDecompose(nextMatrix);
			object.set({
				flipX: false,
				flipY: false
			});
			object.set({
				angle: decomposed.angle,
				scaleX: decomposed.scaleX,
				scaleY: decomposed.scaleY,
				skewX: decomposed.skewX,
				skewY: (_a = decomposed.skewY) !== null && _a !== void 0 ? _a : 0
			});
			restoreCenter = targetCenter;
			committed = true;
		} finally {
			if (!committed) object.set(previousTransform);
			object.setPositionByOrigin(restoreCenter, "center", "center");
			object.setCoords();
		}
	}

// dist/esm/foundations/overlay/overlay-errors.js
	var OverlayRecoverableObjectError = class extends CoreRuntimeError {
		constructor(message, cause) {
			super(`[ImageEditor] Recoverable overlay object failure: ${message}`, {
				code: "OVERLAY_RECOVERABLE_OBJECT_ERROR",
				cause,
				behavior: "recoverable-object"
			});
		}
	};

// dist/esm/foundations/overlay/overlay-foundation-controller.js
	const INTERACTIVE_MUTATION_BOUNDARY = Symbol.for("@bensitu/image-editor/internal-interactive-mutation-boundary/v1");
	function withInteractiveMutationBoundary(request, boundary) {
		return Object.assign(request, { [INTERACTIVE_MUTATION_BOUNDARY]: boundary });
	}
	function getActiveCanvasObjects(canvas) {
		var _a;
		const candidate = canvas;
		if (typeof candidate.getActiveObjects === "function") return candidate.getActiveObjects();
		const active = (_a = candidate.getActiveObject) === null || _a === void 0 ? void 0 : _a.call(candidate);
		return active ? [active] : [];
	}
	function isSessionCanvasObject(object) {
		const candidate = object;
		return candidate.editorObjectKind === "session" && typeof candidate.sessionObjectType === "string";
	}
	const EMPTY_SELECTION_STATE = Object.freeze({
		ids: Object.freeze([]),
		primaryId: null,
		kinds: Object.freeze([])
	});
	function isAbortError(error) {
		return typeof error === "object" && error !== null && "name" in error && error.name === "AbortError";
	}
	function abortError$2(message) {
		if (typeof DOMException === "function") return new DOMException(message, "AbortError");
		const error = new Error(message);
		error.name = "AbortError";
		return error;
	}
	function gestureAction(value) {
		if (value === "rotate" || (value === null || value === void 0 ? void 0 : value.includes("rotate"))) return "rotate";
		if (value === "scale" || (value === null || value === void 0 ? void 0 : value.includes("scale"))) return "scale";
		return "move";
	}
	var OverlayFlattenError = class extends CoreRuntimeError {
		constructor(message, cause) {
			super(`[ImageEditor] Overlay flatten failed: ${message}`, {
				code: "OVERLAY_FLATTEN_ERROR",
				cause
			});
		}
	};
	async function decodeFlattenImage(fabric, dataUrl, timeoutMs, parentSignal) {
		var _a, _b;
		const controller = new AbortController();
		const abort = () => controller.abort(parentSignal.reason);
		parentSignal.addEventListener("abort", abort, { once: true });
		if (parentSignal.aborted) abort();
		const timeout = setTimeout(() => {
			const cause = /* @__PURE__ */ new Error(`Overlay flatten decode exceeded ${timeoutMs}ms.`);
			cause.name = "TimeoutError";
			controller.abort(new OverlayFlattenError("replacement image decode timed out.", cause));
		}, timeoutMs);
		try {
			return await settleAbortable(fabric.FabricImage.fromURL(dataUrl, {
				crossOrigin: "anonymous",
				signal: controller.signal
			}), controller.signal, (lateImage) => lateImage.dispose());
		} catch (error) {
			if (parentSignal.aborted) throw (_a = parentSignal.reason) !== null && _a !== void 0 ? _a : error;
			if (controller.signal.aborted) throw (_b = controller.signal.reason) !== null && _b !== void 0 ? _b : error;
			throw new OverlayFlattenError("replacement image decode failed.", error);
		} finally {
			clearTimeout(timeout);
			parentSignal.removeEventListener("abort", abort);
		}
	}
	const OVERLAY_STATE_ID = "foundation:overlay";
	const OVERLAY_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
	function isRecord$8(value) {
		return typeof value === "object" && value !== null && !Array.isArray(value);
	}
	function freezePersistence(definition) {
		const persistence = definition.persistence;
		const failure = (message) => {
			throw new PluginManifestError(`Plugin "${definition.ownerPluginId}" Overlay Kind "${definition.id}" ${message}`, { pluginId: definition.ownerPluginId });
		};
		if (!isRecord$8(persistence)) return failure("must declare persistence.");
		if (persistence.mode === "transient") {
			if (Object.prototype.hasOwnProperty.call(persistence, "codec")) return failure("must not attach a Codec in transient mode.");
			return Object.freeze({ mode: "transient" });
		}
		if (persistence.mode !== "persistent") return failure("must use persistent or transient mode.");
		const codec = persistence.codec;
		if (!isRecord$8(codec) || typeof codec.type !== "string" || !isRuntimeIdentifier(codec.type) || typeof codec.version !== "string" || !isValidSemVer(codec.version) || typeof codec.serialize !== "function" || typeof codec.validate !== "function" || typeof codec.deserialize !== "function") return failure("requires a valid Codec with type, SemVer version, serialize, validate, and deserialize.");
		const frozenCodec = Object.freeze({
			type: codec.type,
			version: codec.version,
			serialize: codec.serialize,
			validate: codec.validate,
			deserialize: codec.deserialize
		});
		return Object.freeze({
			mode: "persistent",
			codec: frozenCodec
		});
	}
	function isSerializedRecord(value) {
		return isRecord$8(value) && typeof value.kind === "string" && value.kind.trim().length > 0 && typeof value.persistentId === "string" && OVERLAY_ID_PATTERN.test(value.persistentId) && typeof value.hidden === "boolean" && typeof value.locked === "boolean" && isRecord$8(value.codec) && typeof value.codec.type === "string" && isRuntimeIdentifier(value.codec.type) && typeof value.codec.version === "string" && isValidSemVer(value.codec.version) && Object.prototype.hasOwnProperty.call(value, "data");
	}
	function validateStateShape(value) {
		return isRecord$8(value) && value.version === 1 && Array.isArray(value.overlays) && value.overlays.length <= 1e5 && value.overlays.every(isSerializedRecord) && Array.isArray(value.selectionIds) && value.selectionIds.every((persistentId) => typeof persistentId === "string" && OVERLAY_ID_PATTERN.test(persistentId)) && new Set(value.selectionIds).size === value.selectionIds.length;
	}
	function getImageExportRegion(image, canvas) {
		image.setCoords();
		const bounds = image.getBoundingRect();
		const measuredCanvasWidth = canvas.getWidth();
		const measuredCanvasHeight = canvas.getHeight();
		const canvasWidth = Number.isFinite(measuredCanvasWidth) && measuredCanvasWidth > 0 ? Math.max(1, Math.round(measuredCanvasWidth)) : 1;
		const canvasHeight = Number.isFinite(measuredCanvasHeight) && measuredCanvasHeight > 0 ? Math.max(1, Math.round(measuredCanvasHeight)) : 1;
		if (!Number.isFinite(bounds.left) || !Number.isFinite(bounds.top) || !Number.isFinite(bounds.width) || !Number.isFinite(bounds.height) || bounds.width <= 0 || bounds.height <= 0) return Object.freeze({
			left: 0,
			top: 0,
			width: canvasWidth,
			height: canvasHeight
		});
		const left = Math.min(canvasWidth - 1, Math.max(0, Math.floor(bounds.left)));
		const top = Math.min(canvasHeight - 1, Math.max(0, Math.floor(bounds.top)));
		const right = Math.min(canvasWidth, Math.max(left + 1, Math.ceil(bounds.left + bounds.width)));
		const bottom = Math.min(canvasHeight, Math.max(top + 1, Math.ceil(bounds.top + bounds.height)));
		return Object.freeze({
			left,
			top,
			width: Math.max(1, right - left),
			height: Math.max(1, bottom - top)
		});
	}
	function captureTransform(object) {
		var _a, _b;
		return Object.freeze({
			left: Number(object.left) || 0,
			top: Number(object.top) || 0,
			scaleX: Number(object.scaleX) || 1,
			scaleY: Number(object.scaleY) || 1,
			angle: Number(object.angle) || 0,
			skewX: Number(object.skewX) || 0,
			skewY: Number(object.skewY) || 0,
			flipX: object.flipX === true,
			flipY: object.flipY === true,
			originX: (_a = object.originX) !== null && _a !== void 0 ? _a : "left",
			originY: (_b = object.originY) !== null && _b !== void 0 ? _b : "top",
			visible: object.visible !== false,
			selectable: object.selectable !== false,
			evented: object.evented !== false
		});
	}
	function parseExportOptions(value) {
		if (!isRecord$8(value)) return {};
		const includeKinds = Array.isArray(value.includeKinds) ? value.includeKinds.filter((kind) => typeof kind === "string") : void 0;
		const excludeKinds = Array.isArray(value.excludeKinds) ? value.excludeKinds.filter((kind) => typeof kind === "string") : void 0;
		return Object.freeze({
			...includeKinds ? { includeKinds: Object.freeze(includeKinds) } : {},
			...excludeKinds ? { excludeKinds: Object.freeze(excludeKinds) } : {},
			includeHidden: value.includeHidden === true
		});
	}
	var OverlayFoundationController = class {
		constructor(host, state, mementos, geometry, mutations, exportPort) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "mementos", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mementos
			});
			Object.defineProperty(this, "geometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: geometry
			});
			Object.defineProperty(this, "mutations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mutations
			});
			Object.defineProperty(this, "kinds", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "policies", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "interactionPolicies", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "serializers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "renderers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "byId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "byObject", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new WeakMap()
			});
			Object.defineProperty(this, "selectionListeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "registrations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "retainedSelection", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: EMPTY_SELECTION_STATE
			});
			Object.defineProperty(this, "preservedRecords", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "registrationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "generatedIdSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "activeGesture", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "gestureCommitTail", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "lastGestureTransaction", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "attached", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "onObjectAdded", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					if (event.target) this.indexObject(event.target);
				}
			});
			Object.defineProperty(this, "onObjectRemoved", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					if (event.target) this.unindexObject(event.target);
				}
			});
			Object.defineProperty(this, "onSelectionChanged", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: () => this.emitSelection()
			});
			Object.defineProperty(this, "onBeforeTransform", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					var _a, _b, _c;
					const target = (_a = event.target) !== null && _a !== void 0 ? _a : (_b = event.transform) === null || _b === void 0 ? void 0 : _b.target;
					if (!target) return;
					this.beginGesture(target, gestureAction((_c = event.transform) === null || _c === void 0 ? void 0 : _c.action));
				}
			});
			Object.defineProperty(this, "onObjectMoving", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					this.previewGesture(event.target, "move");
				}
			});
			Object.defineProperty(this, "onObjectScaling", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					this.previewGesture(event.target, "scale");
				}
			});
			Object.defineProperty(this, "onObjectRotating", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					this.previewGesture(event.target, "rotate");
				}
			});
			Object.defineProperty(this, "onObjectModified", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: (event) => {
					if (!event.target || !this.activeGesture) return;
					const eventIds = new Set(this.resolveOverlayTargets(event.target).map((entry) => entry.persistentId));
					if (eventIds.size > 0 && this.activeGesture.targets.some((entry) => !eventIds.has(entry.persistentId))) {
						this.failGesture(this.activeGesture, new CoreRuntimeError("[ImageEditor] Overlay gesture target changed before commit."));
						return;
					}
					this.resolveGesture(this.activeGesture);
				}
			});
			Object.defineProperty(this, "onMouseUp", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: () => {
					const gesture = this.activeGesture;
					if (!gesture || gesture.completionSettled) return;
					const reason = abortError$2("Overlay gesture ended without modifying its target.");
					gesture.quietCancellationReason = reason;
					this.failGesture(gesture, reason);
				}
			});
			try {
				this.registrations.push(state.registerObjectProperties({
					owner: OVERLAY_STATE_ID,
					keys: [
						"editorOverlayKind",
						"editorOverlayId",
						"editorOverlayHidden",
						"editorOverlayLocked"
					]
				}));
				this.registrations.push(state.registerExternalObject(OVERLAY_STATE_ID, (object) => typeof object.editorOverlayKind === "string"));
				this.registrations.push(state.registerSlice({
					id: OVERLAY_STATE_ID,
					version: 1,
					capturePolicy: "always",
					capture: () => this.captureState(),
					validate: (value) => this.validateSnapshotState(value),
					restore: (value) => this.restoreState(value),
					clearState: () => this.resetState()
				}));
				this.registrations.push(geometry.registerParticipant({
					id: OVERLAY_STATE_ID,
					order: 100,
					supports: () => true,
					prepare: (mutation) => this.prepareGeometry(mutation),
					apply: (mutation, prepared, context) => this.applyGeometry(mutation, prepared, context),
					synchronize: (mutation) => this.synchronizeGeometry(mutation),
					rollback: (mutation, prepared) => {
						this.rollbackGeometry(prepared);
					}
				}));
				this.registrations.push(exportPort.register(OVERLAY_STATE_ID, {
					id: OVERLAY_STATE_ID,
					order: 100,
					isEnabled: () => this.byId.size > 0,
					render: (context) => this.renderExport(context.canvas, context.options)
				}));
			} catch (error) {
				disposeInReverseSync(this.registrations, { pluginId: OVERLAY_STATE_ID });
				this.registrations.length = 0;
				throw error;
			}
			if (host.getCanvas()) this.attach();
		}
		attach() {
			this.assertActive("attach Overlay Foundation");
			if (this.attached) return;
			const canvas = this.host.requireCanvas("attach Overlay Foundation");
			if (typeof canvas.on === "function") {
				canvas.on("object:added", this.onObjectAdded);
				canvas.on("object:removed", this.onObjectRemoved);
				canvas.on("before:transform", this.onBeforeTransform);
				canvas.on("object:moving", this.onObjectMoving);
				canvas.on("object:scaling", this.onObjectScaling);
				canvas.on("object:rotating", this.onObjectRotating);
				canvas.on("object:modified", this.onObjectModified);
				canvas.on("mouse:up", this.onMouseUp);
				canvas.on("selection:created", this.onSelectionChanged);
				canvas.on("selection:updated", this.onSelectionChanged);
				canvas.on("selection:cleared", this.onSelectionChanged);
			}
			const element = canvas.upperCanvasEl;
			const ownerWindow = element === null || element === void 0 ? void 0 : element.ownerDocument.defaultView;
			ownerWindow === null || ownerWindow === void 0 || ownerWindow.addEventListener("blur", this.onMouseUp);
			element === null || element === void 0 || element.addEventListener("pointercancel", this.onMouseUp);
			element === null || element === void 0 || element.addEventListener("lostpointercapture", this.onMouseUp);
			this.registrations.push(createDisposable(() => {
				ownerWindow === null || ownerWindow === void 0 || ownerWindow.removeEventListener("blur", this.onMouseUp);
				element === null || element === void 0 || element.removeEventListener("pointercancel", this.onMouseUp);
				element === null || element === void 0 || element.removeEventListener("lostpointercapture", this.onMouseUp);
			}));
			this.attached = true;
			this.rebuildIndex();
		}
		registerKind(definition) {
			this.assertActive("register an overlay kind");
			if (!isRecord$8(definition) || typeof definition.classify !== "function" || typeof definition.getPersistentId !== "function" || definition.setPersistentId !== void 0 && typeof definition.setPersistentId !== "function") throw new PluginManifestError("Overlay Kind registration requires callable classify and persistent identity members.", isRecord$8(definition) && typeof definition.ownerPluginId === "string" ? { pluginId: definition.ownerPluginId } : {});
			this.assertRuntimeIdentifier(definition.id, "Overlay kind id");
			this.assertRuntimeIdentifier(definition.ownerPluginId, "Overlay kind owner");
			const persistence = freezePersistence(definition);
			const existing = this.kinds.get(definition.id);
			if (existing) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${definition.id}" is already registered by "${existing.definition.ownerPluginId}".`);
			const record = {
				definition: Object.freeze({
					...definition,
					persistence
				}),
				registrationOrder: this.registrationSequence++
			};
			this.kinds.set(definition.id, record);
			if (persistence.mode === "persistent") this.serializers.set(definition.id, persistence.codec);
			this.rebuildIndex();
			return createDisposable(() => {
				if (this.kinds.get(definition.id) !== record) return;
				this.kinds.delete(definition.id);
				this.serializers.delete(definition.id);
				const canvas = this.host.getCanvas();
				for (const indexed of [...this.byId.values()]) {
					if (indexed.kind !== record) continue;
					if (canvas) canvas.remove(indexed.object);
					this.unindexObject(indexed.object);
					indexed.object.dispose();
				}
				this.rebuildIndex();
			});
		}
		registerGeometryPolicy(policy) {
			this.assertActive("register an overlay geometry policy");
			this.assertRuntimeIdentifier(policy.id, "Overlay geometry policy id");
			this.requireKindOwner(policy.kind, policy.ownerPluginId);
			if (this.policies.has(policy.kind)) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${policy.kind}" already has a geometry policy.`);
			const frozen = Object.freeze({ ...policy });
			this.policies.set(policy.kind, frozen);
			return createDisposable(() => {
				if (this.policies.get(policy.kind) === frozen) this.policies.delete(policy.kind);
			});
		}
		registerInteractionPolicy(policy) {
			this.assertActive("register an overlay interaction policy");
			this.assertRuntimeIdentifier(policy.id, "Overlay interaction policy id");
			this.requireKindOwner(policy.kind, policy.ownerPluginId);
			if (this.interactionPolicies.has(policy.kind)) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${policy.kind}" already has an interaction policy.`);
			const frozen = Object.freeze({ ...policy });
			this.interactionPolicies.set(policy.kind, frozen);
			return createDisposable(() => {
				if (this.interactionPolicies.get(policy.kind) === frozen) this.interactionPolicies.delete(policy.kind);
			});
		}
		registerExportRenderer(renderer) {
			this.assertActive("register an overlay export renderer");
			this.assertRuntimeIdentifier(renderer.id, "Overlay export renderer id");
			this.requireKindOwner(renderer.kind, renderer.ownerPluginId);
			if (!Number.isFinite(renderer.order)) throw new CoreRuntimeError("[ImageEditor] Overlay export renderer order must be finite.");
			if (this.renderers.has(renderer.kind)) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${renderer.kind}" already has an export renderer.`);
			const frozen = Object.freeze({ ...renderer });
			this.renderers.set(renderer.kind, frozen);
			return createDisposable(() => {
				if (this.renderers.get(renderer.kind) === frozen) this.renderers.delete(renderer.kind);
			});
		}
		list(query = {}) {
			this.assertActive("list overlays");
			const kinds = query.kinds ? new Set(query.kinds) : null;
			const ids = query.ids ? new Set(query.ids) : null;
			const canvas = this.host.requireCanvas("list overlays");
			return Object.freeze(canvas.getObjects().filter((object) => {
				const indexed = this.byObject.get(object);
				if (!indexed) return false;
				const classification = this.classificationFor(indexed);
				return (!kinds || kinds.has(classification.kind)) && (!ids || ids.has(classification.persistentId)) && (query.includeHidden === true || !classification.hidden) && (query.includeLocked === true || !classification.locked);
			}));
		}
		getByPersistentId(id) {
			var _a, _b;
			this.assertActive("get an overlay");
			return (_b = (_a = this.byId.get(id)) === null || _a === void 0 ? void 0 : _a.object) !== null && _b !== void 0 ? _b : null;
		}
		classify(object) {
			this.assertActive("classify an overlay");
			const indexed = this.byObject.get(object);
			return indexed ? this.classificationFor(indexed) : null;
		}
		getStateKind(kind) {
			var _a, _b;
			return (_b = (_a = this.kinds.get(kind)) === null || _a === void 0 ? void 0 : _a.definition) !== null && _b !== void 0 ? _b : null;
		}
		getSelection() {
			this.assertActive("read overlay selection");
			return this.readSelection();
		}
		readSelection() {
			var _a, _b;
			const canvas = this.host.getCanvas();
			if (!canvas) return this.retainedSelection;
			const classifications = getActiveCanvasObjects(canvas).map((object) => this.byObject.get(object)).filter((entry) => entry !== void 0).map((entry) => this.classificationFor(entry));
			if (classifications.length === 0 && canvas.getObjects().some((object) => isSessionCanvasObject(object))) return this.retainedSelection;
			this.retainedSelection = Object.freeze({
				ids: Object.freeze(classifications.map((entry) => entry.persistentId)),
				primaryId: (_b = (_a = classifications[0]) === null || _a === void 0 ? void 0 : _a.persistentId) !== null && _b !== void 0 ? _b : null,
				kinds: Object.freeze([...new Set(classifications.map((entry) => entry.kind))])
			});
			return this.retainedSelection;
		}
		select(ids) {
			this.assertActive("select overlays");
			this.applySelection(ids);
		}
		applySelection(ids) {
			var _a, _b;
			const canvas = this.host.getCanvas();
			if (!canvas) throw new CoreRuntimeError("[ImageEditor] Overlay selection requires Canvas.");
			const objects = ids.map((id) => this.requireIndexed(id).object);
			const classifications = objects.map((object) => this.classificationFor(this.byObject.get(object)));
			this.retainedSelection = Object.freeze({
				ids: Object.freeze(classifications.map((entry) => entry.persistentId)),
				primaryId: (_b = (_a = classifications[0]) === null || _a === void 0 ? void 0 : _a.persistentId) !== null && _b !== void 0 ? _b : null,
				kinds: Object.freeze([...new Set(classifications.map((entry) => entry.kind))])
			});
			if (objects.length === 0) canvas.discardActiveObject();
			else if (objects.length === 1) canvas.setActiveObject(objects[0]);
			else canvas.setActiveObject(new this.host.fabric.ActiveSelection(objects, { canvas }));
			this.host.requestRender();
			this.emitSelection();
		}
		discardSelection() {
			this.assertActive("discard overlay selection");
			this.retainedSelection = EMPTY_SELECTION_STATE;
			this.host.requireCanvas("discard overlay selection").discardActiveObject();
			this.host.requestRender();
			this.emitSelection();
		}
		onSelectionChange(listener) {
			this.assertActive("subscribe to overlay selection");
			this.selectionListeners.add(listener);
			return createDisposable(() => {
				this.selectionListeners.delete(listener);
			});
		}
		hideForPreview(ids) {
			this.assertActive("hide overlays");
			const targets = this.resolveOverlayIds(ids);
			for (const target of targets) {
				const existing = target.preview;
				if (existing) {
					existing[2] += 1;
					continue;
				}
				target.preview = [
					target.object.visible !== false,
					this.classificationFor(target).hidden,
					1
				];
				target.object.visible = false;
			}
			if (targets.length) this.host.requestRender();
			return createDisposable(() => {
				let restored = false;
				for (const target of targets) {
					const record = target.preview;
					if (!record) continue;
					if (--record[2]) continue;
					delete target.preview;
					target.object.visible = record[0];
					restored = true;
				}
				if (restored && !this.disposed) this.host.requestRender();
			});
		}
		setHidden(id, hidden) {
			return this.mutate({
				id: this.nextMutationId("visibility"),
				operationId: "overlay:set-hidden",
				action: "visibility",
				objectIds: [id],
				metadata: Object.freeze({ hidden }),
				mutate: () => this.applyHidden(id, hidden)
			});
		}
		setLocked(id, locked) {
			return this.mutate({
				id: this.nextMutationId("locking"),
				operationId: "overlay:set-locked",
				action: "locking",
				objectIds: [id],
				metadata: Object.freeze({ locked }),
				mutate: () => this.applyLocked(id, locked)
			});
		}
		bringForward(id) {
			return this.mutateLayer(id, "forward", () => this.moveRelative(id, 1));
		}
		sendBackward(id) {
			return this.mutateLayer(id, "backward", () => this.moveRelative(id, -1));
		}
		bringToFront(id) {
			return this.mutateLayer(id, "front", () => {
				const overlays = this.indexedCanvasObjects();
				this.moveToOverlayIndex(id, overlays.length - 1, overlays);
			});
		}
		sendToBack(id) {
			return this.mutateLayer(id, "back", () => this.moveToOverlayIndex(id, 0, this.indexedCanvasObjects()));
		}
		async mutate(request) {
			this.assertActive("run an overlay mutation");
			this.assertOpaqueIdentifier(request.id, "Overlay mutation id");
			this.assertRuntimeIdentifier(request.operationId, "Overlay mutation operation id");
			this.assertOpaqueIdentifier(request.action, "Overlay mutation action");
			let initialTargets = [];
			let affectedTargets = initialTargets;
			let descriptor = null;
			return this.mutations.run({
				id: request.id,
				kind: "overlay",
				rollback: () => void 0,
				operationId: request.operationId,
				conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
				...request.parent ? { parent: request.parent } : {},
				...request.metadata ? { metadata: request.metadata } : {},
				mutate: async (transaction) => {
					var _a;
					initialTargets = this.resolveOverlayIds((_a = request.objectIds) !== null && _a !== void 0 ? _a : []);
					const context = this.createMutationContext(transaction, request.action, initialTargets);
					return request.mutate(context);
				},
				synchronize: async (result, transaction) => {
					var _a;
					this.rebuildIndex();
					const context = this.createMutationContext(transaction, request.action, initialTargets);
					const additional = request.affectedObjects ? await request.affectedObjects(result, context) : [];
					affectedTargets = this.mergeTargets(initialTargets, this.resolveOverlayObjects(additional));
					descriptor = this.createMutationDescriptor(request.id, request.operationId, request.action, affectedTargets, transaction.metadata);
					await this.runInteractionPolicies(affectedTargets, descriptor, transaction, "synchronize");
					await ((_a = request.synchronize) === null || _a === void 0 ? void 0 : _a.call(request, result, context));
				},
				validate: async (result, transaction) => {
					var _a;
					const currentDescriptor = descriptor;
					if (!currentDescriptor) throw new CoreRuntimeError("[ImageEditor] Overlay mutation synchronization did not produce a descriptor.");
					await this.validateMutation(affectedTargets, currentDescriptor, transaction);
					await ((_a = request.validate) === null || _a === void 0 ? void 0 : _a.call(request, result, this.createMutationContext(transaction, request.action, affectedTargets)));
				},
				describeCommit: () => {
					if (!descriptor) throw new CoreRuntimeError("[ImageEditor] Overlay mutation descriptor is unavailable at commit.");
					return descriptor;
				}
			}).then((result) => {
				this.disposeDetachedObjects(initialTargets.map((entry) => entry.object).filter((object) => !object.canvas), "Removed Overlay object cleanup failed.");
				return result;
			});
		}
		add(objects) {
			if (objects.length === 0) return Promise.resolve();
			const uniqueObjects = Object.freeze([...new Set(objects)]);
			return this.mutate({
				id: this.nextMutationId("create"),
				operationId: "overlay:add",
				action: "create",
				metadata: Object.freeze({ objectCount: uniqueObjects.length }),
				mutate: () => {
					const canvas = this.host.requireCanvas("add overlays");
					for (const object of uniqueObjects) canvas.add(object);
				},
				affectedObjects: () => {
					const indexed = this.resolveOverlayObjects(uniqueObjects);
					if (indexed.length !== uniqueObjects.length || indexed.some((entry) => entry.kind.definition.persistence.mode !== "persistent")) throw new CoreRuntimeError("[ImageEditor] Overlay insertion accepts only registered persistent kinds.");
					return uniqueObjects;
				}
			});
		}
		addTransient(objects) {
			if (objects.length === 0) return Promise.resolve();
			const uniqueObjects = Object.freeze([...new Set(objects)]);
			return this.host.runOperation("overlay:transient", async () => {
				const canvas = this.host.requireCanvas("add transient overlays");
				try {
					for (const object of uniqueObjects) canvas.add(object);
					this.rebuildIndex();
					const indexed = this.resolveOverlayObjects(uniqueObjects);
					if (indexed.length !== uniqueObjects.length || indexed.some((entry) => entry.kind.definition.persistence.mode !== "transient")) throw new CoreRuntimeError("[ImageEditor] Transient overlay insertion accepts only registered transient kinds.");
					this.host.requestRender();
				} catch (error) {
					for (const object of uniqueObjects) canvas.remove(object);
					this.rebuildIndex();
					throw error;
				}
			});
		}
		replaceTransient(ids, objects) {
			const uniqueIds = Object.freeze([...new Set(ids)]);
			const uniqueObjects = Object.freeze([...new Set(objects)]);
			if (uniqueIds.length === 0) return this.addTransient(uniqueObjects);
			if (uniqueObjects.length === 0) return this.removeTransient(uniqueIds);
			return this.host.runOperation("overlay:transient", async () => {
				const canvas = this.host.requireCanvas("replace transient overlays");
				const removed = uniqueIds.map((id) => this.requireIndexed(id));
				if (removed.some((entry) => entry.kind.definition.persistence.mode !== "transient")) throw new CoreRuntimeError("[ImageEditor] Transient overlay replacement accepts only transient kinds.");
				try {
					for (const entry of removed) canvas.remove(entry.object);
					for (const object of uniqueObjects) canvas.add(object);
					this.rebuildIndex();
					const inserted = this.resolveOverlayObjects(uniqueObjects);
					if (inserted.length !== uniqueObjects.length || inserted.some((entry) => entry.kind.definition.persistence.mode !== "transient")) throw new CoreRuntimeError("[ImageEditor] Transient overlay replacement produced an invalid kind.");
					this.host.requestRender();
				} catch (error) {
					for (const object of uniqueObjects) canvas.remove(object);
					for (const entry of removed) if (!canvas.getObjects().includes(entry.object)) canvas.add(entry.object);
					this.rebuildIndex();
					throw error;
				}
			});
		}
		remove(ids) {
			if (ids.length === 0) return Promise.resolve();
			const uniqueIds = Object.freeze([...new Set(ids)]);
			return this.mutate({
				id: this.nextMutationId("delete"),
				operationId: "overlay:remove",
				action: "delete",
				objectIds: uniqueIds,
				metadata: Object.freeze({ objectCount: uniqueIds.length }),
				mutate: () => {
					const canvas = this.host.requireCanvas("remove overlays");
					const objects = uniqueIds.map((id) => this.requireIndexed(id).object);
					if (getActiveCanvasObjects(canvas).some((object) => objects.includes(object))) canvas.discardActiveObject();
					for (const object of objects) canvas.remove(object);
				}
			});
		}
		removeTransient(ids) {
			if (ids.length === 0) return Promise.resolve();
			const uniqueIds = Object.freeze([...new Set(ids)]);
			return this.host.runOperation("overlay:transient", async () => {
				const entries = uniqueIds.map((id) => this.requireIndexed(id));
				if (entries.some((entry) => entry.kind.definition.persistence.mode !== "transient")) throw new CoreRuntimeError("[ImageEditor] Transient overlay removal accepts only transient kinds.");
				const canvas = this.host.requireCanvas("remove transient overlays");
				if (getActiveCanvasObjects(canvas).some((object) => entries.some((entry) => entry.object === object))) canvas.discardActiveObject();
				for (const entry of entries) canvas.remove(entry.object);
				this.rebuildIndex();
				this.host.requestRender();
			});
		}
		async cancelActiveGesture(reason = abortError$2("Overlay gesture was cancelled.")) {
			const gesture = this.activeGesture;
			if (!(gesture === null || gesture === void 0 ? void 0 : gesture.transaction)) return;
			this.failGesture(gesture, reason);
			try {
				await gesture.transaction;
			} catch (error) {
				if (!isAbortError(error) && error !== reason) throw error;
			}
		}
		waitForIdle() {
			var _a, _b, _c;
			return (_c = (_b = (_a = this.activeGesture) === null || _a === void 0 ? void 0 : _a.transaction) !== null && _b !== void 0 ? _b : this.lastGestureTransaction) !== null && _c !== void 0 ? _c : Promise.resolve();
		}
		async flatten(query = {}, options = {}) {
			this.assertActive("flatten overlays");
			const selectedIds = this.list({
				...query,
				includeHidden: query.includeHidden === true,
				includeLocked: true
			}).filter((object) => {
				var _a;
				return ((_a = this.byObject.get(object)) === null || _a === void 0 ? void 0 : _a.kind.definition.persistence.mode) === "persistent";
			}).map((object) => this.byObject.get(object).persistentId);
			if (selectedIds.length === 0) return;
			const flattenedObjects = [];
			this.assertFlattenBudget();
			await this.geometry.run({
				id: `overlay:flatten:${Date.now()}:${++this.generatedIdSequence}`,
				kind: "flatten",
				operationId: "overlay:flatten",
				metadata: Object.freeze({ overlayCount: selectedIds.length }),
				mutateBase: async ({ signal, transaction }) => {
					var _a, _b, _c;
					const selected = selectedIds.flatMap((id) => {
						const indexed = this.byId.get(id);
						if (!indexed || query.includeHidden !== true && this.classificationFor(indexed).hidden) return [];
						return [indexed.object];
					});
					if (selected.length === 0) throw new CoreRuntimeError("[ImageEditor] No persistent overlays remain to flatten.");
					const canvas = this.host.requireCanvas("flatten overlays");
					const baseImage = this.host.getBaseImage();
					if (!baseImage) throw new CoreRuntimeError("[ImageEditor] Cannot flatten without a base image.");
					this.assertFlattenBudget(canvas, baseImage);
					const exportElement = canvas.lowerCanvasEl.ownerDocument.createElement("canvas");
					const exportCanvas = new this.host.fabric.StaticCanvas(exportElement, {
						width: canvas.getWidth(),
						height: canvas.getHeight(),
						backgroundColor: rasterBackground((_a = options.format) !== null && _a !== void 0 ? _a : "png", this.host.backgroundColor),
						enableRetinaScaling: false,
						renderOnAddRemove: false
					});
					try {
						const format = (_b = options.format) !== null && _b !== void 0 ? _b : "png";
						const quality = Math.max(0, Math.min(1, (_c = options.quality) !== null && _c !== void 0 ? _c : .92));
						const exportOptions = Object.freeze({
							area: "image",
							format,
							quality,
							multiplier: 1
						});
						const baseClone = await baseImage.clone();
						Reflect.set(baseClone, "editorObjectKind", "baseImage");
						exportCanvas.add(baseClone);
						exportCanvas.sendObjectToBack(baseClone);
						await this.renderObjects(exportCanvas, selected, exportOptions);
						exportCanvas.renderAll();
						const dataUrl = exportCanvas.toDataURL({
							format,
							quality,
							multiplier: 1,
							...getImageExportRegion(baseImage, canvas)
						});
						const output = inspectRasterOutput(dataUrl);
						if (output.bytes > this.host.getImageResourcePolicy().maxInputBytes) throw new OverlayFlattenError("Raster output exceeds the Core input budget.");
						let replacement = null;
						let replacementTransferred = false;
						try {
							replacement = await decodeFlattenImage(this.host.fabric, dataUrl, this.host.getImageResourcePolicy().imageLoadTimeoutMs, signal);
							replacement.set({
								left: 0,
								top: 0,
								originX: "left",
								originY: "top",
								scaleX: 1,
								scaleY: 1,
								selectable: false,
								evented: false
							});
							replacement.setCoords();
							this.host.replaceBaseImage(transaction, replacement, {
								baseScale: 1,
								mimeType: output.mimeType
							});
							replacementTransferred = true;
							for (const object of selected) {
								canvas.remove(object);
								flattenedObjects.push(object);
							}
						} catch (error) {
							if (replacement && !replacementTransferred) try {
								replacement.dispose();
							} catch (cleanupError) {
								throw new OverlayFlattenError("rejected replacement cleanup failed.", Object.freeze([error, cleanupError]));
							}
							throw error;
						}
					} finally {
						await exportCanvas.dispose();
					}
				}
			});
			this.disposeDetachedObjects(flattenedObjects, "Flattened Overlay object cleanup failed.");
		}
		assertFlattenBudget(canvas = this.host.requireCanvas("validate flatten dimensions"), baseImage = this.host.getBaseImage()) {
			if (!baseImage) throw new CoreRuntimeError("[ImageEditor] Cannot flatten without a base image.");
			const policy = this.host.getImageResourcePolicy();
			const budget = {
				maxDimension: policy.maxExportDimension,
				maxPixels: policy.maxExportPixels
			};
			const region = getImageExportRegion(baseImage, canvas);
			if (!isRasterAllocationWithinBudget(canvas.getWidth(), canvas.getHeight(), budget) || !isRasterAllocationWithinBudget(region.width, region.height, budget)) throw new CoreRuntimeError("[ImageEditor] Flatten dimensions exceed the configured budget.");
		}
		dispose() {
			if (this.disposed) return;
			if (this.activeGesture) this.failGesture(this.activeGesture, abortError$2("Overlay Foundation was disposed during an active gesture."));
			const canvas = this.host.getCanvas();
			if (canvas) {
				for (const indexed of [...this.byId.values()]) if (indexed.kind.definition.persistence.mode === "transient") canvas.remove(indexed.object);
			}
			if (canvas && typeof canvas.off === "function") {
				canvas.off("object:added", this.onObjectAdded);
				canvas.off("object:removed", this.onObjectRemoved);
				canvas.off("before:transform", this.onBeforeTransform);
				canvas.off("object:moving", this.onObjectMoving);
				canvas.off("object:scaling", this.onObjectScaling);
				canvas.off("object:rotating", this.onObjectRotating);
				canvas.off("object:modified", this.onObjectModified);
				canvas.off("mouse:up", this.onMouseUp);
				canvas.off("selection:created", this.onSelectionChanged);
				canvas.off("selection:updated", this.onSelectionChanged);
				canvas.off("selection:cleared", this.onSelectionChanged);
			}
			const registrationErrors = disposeInReverseSync(this.registrations, { pluginId: OVERLAY_STATE_ID });
			this.registrations.length = 0;
			this.selectionListeners.clear();
			this.setPreviewObjectsHidden(false);
			this.byId.clear();
			this.kinds.clear();
			this.policies.clear();
			this.interactionPolicies.clear();
			this.serializers.clear();
			this.renderers.clear();
			this.preservedRecords = [];
			this.attached = false;
			this.disposed = true;
			if (registrationErrors.length > 0) throw new CoreRuntimeError(`[ImageEditor] Overlay Foundation disposal had ${registrationErrors.length} registration cleanup error(s).`);
		}
		captureState() {
			var _a;
			this.setPreviewObjectsHidden(false);
			try {
				const canvas = this.host.getCanvas();
				for (const object of (_a = canvas === null || canvas === void 0 ? void 0 : canvas.getObjects()) !== null && _a !== void 0 ? _a : []) {
					const marked = object;
					if (typeof marked.editorOverlayKind === "string" && !this.byObject.has(object)) throw new CoreRuntimeError(`[ImageEditor] Persistent overlay kind "${marked.editorOverlayKind}" is not registered.`);
				}
				const overlays = [];
				for (const object of this.indexedCanvasObjects()) {
					const indexed = this.byObject.get(object);
					if (indexed.kind.definition.persistence.mode === "transient") continue;
					const serializer = this.serializers.get(indexed.kind.definition.id);
					if (!serializer) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${indexed.kind.definition.id}" has no serializer.`);
					const classification = this.classificationFor(indexed);
					overlays.push(Object.freeze({
						kind: classification.kind,
						persistentId: classification.persistentId,
						hidden: classification.hidden,
						locked: classification.locked,
						codec: Object.freeze({
							type: serializer.type,
							version: serializer.version
						}),
						data: serializer.serialize(object)
					}));
				}
				overlays.push(...this.preservedRecords);
				return Object.freeze({
					version: 1,
					overlays: Object.freeze(overlays),
					selectionIds: this.readSelection().ids
				});
			} finally {
				this.setPreviewObjectsHidden(true);
			}
		}
		validateSnapshotState(value) {
			if (!validateStateShape(value)) return {
				valid: false,
				message: "Overlay Foundation state is malformed."
			};
			const persistentIds = value.overlays.map((record) => record.persistentId);
			if (new Set(persistentIds).size !== persistentIds.length) return {
				valid: false,
				message: "Overlay Foundation state is malformed: duplicate persistent ID detected."
			};
			for (const record of value.overlays) {
				const kind = this.kinds.get(record.kind);
				const serializer = this.serializers.get(record.kind);
				if (!kind || !serializer) return {
					valid: false,
					message: `Overlay kind "${record.kind}" has no installed Object Codec.`
				};
				if (kind.definition.persistence.mode !== "persistent" || record.codec.type !== serializer.type || record.codec.version !== serializer.version) return {
					valid: false,
					message: `Overlay kind "${record.kind}" Object Codec identity is incompatible.`
				};
				if (!serializer.validate(record.data)) return {
					valid: false,
					message: `Overlay "${record.persistentId}" failed Object Codec validation.`
				};
			}
			return {
				valid: true,
				value
			};
		}
		async restoreState(value) {
			var _a, _b;
			const canvas = this.host.getCanvas();
			if (!canvas) throw new CoreRuntimeError("[ImageEditor] Overlay state restore requires Canvas.");
			const restored = [];
			const preserved = [];
			try {
				for (const record of value.overlays) {
					const serializer = this.serializers.get(record.kind);
					const kind = this.kinds.get(record.kind);
					if (!serializer || !kind || kind.definition.persistence.mode !== "persistent" || record.codec.type !== serializer.type || record.codec.version !== serializer.version) {
						preserved.push(record);
						continue;
					}
					if (!serializer.validate(record.data)) throw new CoreRuntimeError(`[ImageEditor] Serialized overlay "${record.persistentId}" is invalid.`);
					const object = await serializer.deserialize(record.data, { fabric: this.host.fabric });
					if (!object || typeof object !== "object" || object.canvas) throw new CoreRuntimeError(`[ImageEditor] Serialized overlay "${record.persistentId}" restored an incompatible object.`);
					restored.push(Object.freeze({
						object,
						record
					}));
					const marked = object;
					marked.editorOverlayKind = record.kind;
					marked.editorOverlayId = record.persistentId;
					marked.editorOverlayHidden = record.hidden;
					marked.editorOverlayLocked = record.locked;
					(_b = (_a = kind.definition).setPersistentId) === null || _b === void 0 || _b.call(_a, object, record.persistentId);
				}
			} catch (error) {
				this.disposeDetachedObjects(restored.map(({ object }) => object), "Rejected Overlay restore object cleanup failed.");
				throw error;
			}
			const previousObjects = [...this.byId.values()].map(({ object }) => object);
			const previousPreserved = this.preservedRecords;
			const previousSelection = this.readSelection().ids;
			try {
				canvas.discardActiveObject();
				for (const object of previousObjects) canvas.remove(object);
				this.byId.clear();
				this.preservedRecords = preserved;
				for (const { object } of restored) canvas.add(object);
				this.rebuildIndex();
				for (const { record } of restored) {
					this.applyHidden(record.persistentId, record.hidden);
					this.applyLocked(record.persistentId, record.locked);
				}
				const restoredSelection = value.selectionIds.filter((persistentId) => this.byId.has(persistentId));
				if (restoredSelection.length > 0) this.applySelection(restoredSelection);
				else this.retainedSelection = EMPTY_SELECTION_STATE;
				this.host.requestRender();
			} catch (error) {
				let rollbackError = null;
				try {
					canvas.discardActiveObject();
					for (const { object } of restored) if (canvas.getObjects().includes(object)) canvas.remove(object);
					this.preservedRecords = previousPreserved;
					for (const object of previousObjects) if (!canvas.getObjects().includes(object)) canvas.add(object);
					this.rebuildIndex();
					if (previousSelection.length > 0) this.applySelection(previousSelection);
					else this.retainedSelection = EMPTY_SELECTION_STATE;
					this.host.requestRender();
				} catch (restoreError) {
					rollbackError = restoreError;
				}
				this.disposeDetachedObjects(restored.map(({ object }) => object), "Rejected Overlay restore object cleanup failed.");
				if (rollbackError) throw new CoreRuntimeError("[ImageEditor] Overlay state restore and local rollback both failed.", {
					code: "OVERLAY_STATE_RESTORE_ROLLBACK_FAILED",
					cause: Object.freeze([error, rollbackError]),
					behavior: "fatal-rollback"
				});
				throw error;
			}
			this.disposeDetachedObjects(previousObjects, "Replaced Overlay object cleanup failed.");
		}
		disposeDetachedObjects(objects, message) {
			for (const object of new Set(objects)) try {
				object.dispose();
			} catch (error) {
				this.host.reportWarning(error, message);
			}
		}
		resetState() {
			const canvas = this.host.getCanvas();
			if (canvas) {
				canvas.discardActiveObject();
				const objects = [...this.byId.values()].map((entry) => entry.object);
				for (const object of objects) canvas.remove(object);
				this.disposeDetachedObjects(objects, "Removed Overlay object cleanup failed.");
			}
			this.byId.clear();
			this.preservedRecords = [];
		}
		beginGesture(target, action) {
			var _a, _b;
			if (this.disposed) return;
			if (((_b = (_a = this.host).canRunOperation) === null || _b === void 0 ? void 0 : _b.call(_a, "overlay:gesture")) === false) return;
			const targets = this.resolveOverlayTargets(target);
			if (targets.length === 0) return;
			let supersededTransaction = null;
			let supersessionReason = null;
			if (this.activeGesture) {
				const currentTargets = this.activeGesture.targets;
				if (currentTargets.length === targets.length && currentTargets.every((entry, index) => {
					var _a;
					return entry.persistentId === ((_a = targets[index]) === null || _a === void 0 ? void 0 : _a.persistentId);
				})) return;
				supersededTransaction = this.activeGesture.transaction;
				supersessionReason = abortError$2("Overlay gesture was superseded by another target.");
				this.failGesture(this.activeGesture, supersessionReason);
			}
			let resolveCompletion;
			let rejectCompletion;
			const completion = new Promise((resolve, reject) => {
				resolveCompletion = resolve;
				rejectCompletion = reject;
			});
			const id = this.nextMutationId("gesture");
			const objectIds = Object.freeze(targets.map((entry) => entry.persistentId));
			const metadata = Object.freeze({
				interactive: true,
				objectIds
			});
			const previewController = new AbortController();
			let before;
			try {
				before = this.mementos.captureMemento();
			} catch (error) {
				this.host.reportError(error, "Overlay gesture boundary capture failed.");
				return;
			}
			const boundary = {
				before,
				after: null
			};
			const gesture = {
				id,
				action,
				targets,
				rollbackTargets: this.captureGestureTargets(targets),
				sealedTargets: null,
				selectionIds: Object.freeze([...this.getSelection().ids]),
				completion,
				resolve: resolveCompletion,
				reject: rejectCompletion,
				boundary,
				previewController,
				completionSettled: false,
				quietCancellationReason: null,
				previewWork: Promise.resolve(),
				transaction: null,
				context: Object.freeze({
					transactionId: id,
					parentTransactionId: null,
					operationId: "overlay:gesture",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					historyOwner: "self",
					eventOwner: "self",
					signal: previewController.signal,
					participantIds: Object.freeze([]),
					metadata
				})
			};
			this.activeGesture = gesture;
			const request = withInteractiveMutationBoundary({
				id,
				kind: "overlay",
				operationId: "overlay:gesture",
				conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
				metadata,
				mutate: async (context) => {
					gesture.context = context;
					await this.waitForGestureCompletion(gesture, context.signal);
					await gesture.previewWork;
					return this.createMutationDescriptor(id, "overlay:gesture", gesture.action, gesture.targets, context.metadata);
				},
				rollback: (context) => this.rollbackGesture(gesture, context),
				synchronize: (descriptor, context) => this.runInteractionPolicies(gesture.targets, descriptor, context, "synchronize"),
				validate: (descriptor, context) => this.validateMutation(gesture.targets, descriptor, context),
				describeCommit: (descriptor) => descriptor
			}, boundary);
			let commitStarted = false;
			const commit = async () => {
				commitStarted = true;
				if (supersededTransaction) await this.rebaseSupersedingGesture(gesture);
				await this.mutations.run(request);
			};
			const previousCommit = this.gestureCommitTail;
			const predecessor = previousCommit && previousCommit === supersededTransaction ? previousCommit.catch((error) => {
				if (error !== supersessionReason) throw error;
			}) : previousCommit;
			const transaction = (predecessor ? predecessor.then(commit) : commit()).catch((error) => {
				if (error === gesture.quietCancellationReason) return;
				throw error;
			});
			gesture.transaction = transaction;
			this.gestureCommitTail = transaction;
			this.lastGestureTransaction = transaction;
			transaction.then(() => {
				this.clearGesture(gesture);
				if (this.gestureCommitTail === transaction) this.gestureCommitTail = null;
			}, () => {
				this.clearGesture(gesture);
				if (this.gestureCommitTail === transaction) this.gestureCommitTail = null;
			});
			transaction.catch((error) => {
				if (commitStarted && !isAbortError(error)) this.host.reportError(error, "Overlay gesture transaction failed.");
			});
		}
		previewGesture(target, action) {
			const gesture = this.activeGesture;
			if (!target || !gesture || gesture.completionSettled) return;
			const previewIds = new Set(this.resolveOverlayTargets(target).map((entry) => entry.persistentId));
			if (gesture.targets.some((entry) => !previewIds.has(entry.persistentId))) {
				this.failGesture(gesture, new CoreRuntimeError("[ImageEditor] Overlay preview target changed mid-gesture."));
				return;
			}
			gesture.action = action;
			const descriptor = this.createMutationDescriptor(gesture.id, "overlay:gesture", action, gesture.targets, gesture.context.metadata);
			gesture.previewWork = gesture.previewWork.then(() => this.runInteractionPolicies(gesture.targets, descriptor, gesture.context, "preview")).catch((error) => {
				this.failGesture(gesture, error);
			});
		}
		resolveGesture(gesture) {
			if (gesture.completionSettled) return;
			try {
				gesture.sealedTargets = this.captureGestureTargets(gesture.targets);
				gesture.boundary.after = this.mementos.captureMemento();
			} catch (error) {
				this.failGesture(gesture, error);
				return;
			}
			gesture.completionSettled = true;
			gesture.resolve();
			this.clearGesture(gesture);
		}
		failGesture(gesture, error) {
			if (gesture.completionSettled) return;
			gesture.completionSettled = true;
			gesture.previewController.abort(error);
			gesture.reject(error);
			this.clearGesture(gesture);
		}
		captureGestureTargets(targets) {
			return Object.freeze(targets.map((entry) => Object.freeze({
				object: entry.object,
				persistentId: entry.persistentId,
				kind: entry.kind.definition.id,
				transform: captureTransform(entry.object)
			})));
		}
		async rebaseSupersedingGesture(gesture) {
			this.rebuildIndex();
			gesture.targets = this.resolveOverlayIds(gesture.targets.map((entry) => entry.persistentId));
			const liveSelection = gesture.selectionIds.filter((persistentId) => this.byId.has(persistentId));
			this.applySelection(liveSelection);
			gesture.boundary.before = this.mementos.captureMemento();
			gesture.rollbackTargets = this.captureGestureTargets(gesture.targets);
			if (!gesture.completionSettled || !gesture.sealedTargets) return;
			const sealedById = new Map(gesture.sealedTargets.map((entry) => [entry.persistentId, entry.transform]));
			for (const target of gesture.targets) {
				const transform = sealedById.get(target.persistentId);
				if (!transform) throw new CoreRuntimeError(`[ImageEditor] Superseding Overlay gesture lost target "${target.persistentId}".`);
				target.object.set(transform);
				target.object.setCoords();
			}
			const descriptor = this.createMutationDescriptor(gesture.id, "overlay:gesture", gesture.action, gesture.targets, gesture.context.metadata);
			await this.runInteractionPolicies(gesture.targets, descriptor, gesture.context, "preview");
			this.host.requestRender();
			gesture.boundary.after = this.mementos.captureMemento();
		}
		async rollbackGesture(gesture, context) {
			await gesture.previewWork;
			if (this.disposed) return;
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			for (let index = gesture.rollbackTargets.length - 1; index >= 0; index -= 1) {
				const entry = gesture.rollbackTargets[index];
				if (!canvas.getObjects().includes(entry.object)) canvas.add(entry.object);
				entry.object.set(entry.transform);
				entry.object.setCoords();
			}
			this.rebuildIndex();
			const selectionIds = gesture.selectionIds.filter((persistentId) => this.byId.has(persistentId));
			this.applySelection(selectionIds);
			const descriptor = this.createMutationDescriptor(gesture.id, "overlay:gesture", gesture.action, gesture.targets, context.metadata);
			await this.runInteractionPolicies(gesture.targets, descriptor, context, "preview");
		}
		clearGesture(gesture) {
			if (this.activeGesture === gesture) this.activeGesture = null;
		}
		async waitForGestureCompletion(gesture, signal) {
			var _a;
			if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : abortError$2("Overlay gesture was aborted.");
			let abort;
			const aborted = new Promise((resolve, reject) => {
				abort = () => {
					var _a;
					return reject((_a = signal.reason) !== null && _a !== void 0 ? _a : abortError$2("Overlay gesture was aborted."));
				};
				signal.addEventListener("abort", abort, { once: true });
			});
			try {
				await Promise.race([gesture.completion, aborted]);
			} finally {
				signal.removeEventListener("abort", abort);
			}
		}
		createMutationContext(transaction, action, targets) {
			return Object.freeze({
				transaction,
				action,
				objectIds: Object.freeze(targets.map((entry) => entry.persistentId))
			});
		}
		createMutationDescriptor(id, operationId, action, targets, metadata) {
			return Object.freeze({
				id,
				operationId,
				action,
				objectIds: Object.freeze(targets.map((entry) => entry.persistentId)),
				objectKinds: Object.freeze(targets.map((entry) => entry.kind.definition.id)),
				metadata
			});
		}
		async runInteractionPolicies(targets, descriptor, transaction, phase) {
			var _a, _b, _c;
			for (const target of targets) {
				const policy = this.interactionPolicies.get(target.kind.definition.id);
				if (!policy) continue;
				const context = Object.freeze({
					...this.createMutationContext(transaction, descriptor.action, targets),
					descriptor,
					phase
				});
				try {
					if (phase === "preview") await ((_a = policy.preview) === null || _a === void 0 ? void 0 : _a.call(policy, target.object, context));
					else if (phase === "synchronize") await ((_b = policy.synchronize) === null || _b === void 0 ? void 0 : _b.call(policy, target.object, context));
					else await ((_c = policy.validate) === null || _c === void 0 ? void 0 : _c.call(policy, target.object, context));
				} catch (error) {
					if (error instanceof OverlayRecoverableObjectError) {
						this.host.reportWarning(error, `A recoverable overlay ${phase} failure was isolated for "${target.persistentId}".`);
						continue;
					}
					throw error;
				}
			}
		}
		async validateMutation(targets, descriptor, transaction) {
			var _a;
			this.rebuildIndex();
			const canvas = this.host.requireCanvas("validate an overlay mutation");
			const liveObjects = new Set(canvas.getObjects());
			if (new Set(descriptor.objectIds).size !== descriptor.objectIds.length) throw new CoreRuntimeError("[ImageEditor] Overlay mutation contains duplicate ids.");
			for (const target of targets) {
				if (target.kind.definition.getPersistentId(target.object) !== target.persistentId) throw new CoreRuntimeError(`[ImageEditor] Overlay "${target.persistentId}" changed persistent identity.`);
				if (descriptor.action !== "delete" && (!liveObjects.has(target.object) || ((_a = this.byId.get(target.persistentId)) === null || _a === void 0 ? void 0 : _a.object) !== target.object)) throw new CoreRuntimeError(`[ImageEditor] Overlay "${target.persistentId}" is missing from the committed index.`);
			}
			if (this.getSelection().ids.some((id) => !this.byId.has(id))) {
				canvas.discardActiveObject();
				this.emitSelection();
			}
			await this.runInteractionPolicies(targets, descriptor, transaction, "validate");
		}
		resolveOverlayTargets(target) {
			const direct = this.byObject.get(target);
			if (direct) return Object.freeze([direct]);
			const grouped = target;
			if (typeof grouped.getObjects !== "function") return Object.freeze([]);
			return this.resolveOverlayObjects(grouped.getObjects());
		}
		resolveOverlayObjects(objects) {
			const targets = [];
			const ids = /* @__PURE__ */ new Set();
			for (const object of objects) {
				const indexed = this.byObject.get(object);
				if (!indexed || ids.has(indexed.persistentId)) continue;
				ids.add(indexed.persistentId);
				targets.push(indexed);
			}
			return Object.freeze(targets);
		}
		resolveOverlayIds(ids) {
			return Object.freeze([...new Set(ids)].map((id) => this.requireIndexed(id)));
		}
		mergeTargets(first, second) {
			const merged = /* @__PURE__ */ new Map();
			for (const target of [...first, ...second]) merged.set(target.persistentId, target);
			return Object.freeze([...merged.values()]);
		}
		applyHidden(id, hidden) {
			const indexed = this.requireIndexed(id);
			const object = indexed.object;
			const preview = indexed.preview;
			const marked = object;
			marked.editorOverlayHidden = hidden;
			if (indexed.kind.definition.setHidden) indexed.kind.definition.setHidden(object, hidden);
			else object.set({ visible: !hidden });
			if (preview) {
				preview[0] = !hidden;
				preview[1] = hidden;
				object.visible = false;
			}
			if (hidden && getActiveCanvasObjects(this.host.requireCanvas("hide an overlay")).includes(object)) this.discardSelection();
		}
		applyLocked(id, locked) {
			const indexed = this.requireIndexed(id);
			const marked = indexed.object;
			marked.editorOverlayLocked = locked;
			if (indexed.kind.definition.setLocked) indexed.kind.definition.setLocked(indexed.object, locked);
			else indexed.object.set({
				selectable: !locked,
				evented: !locked
			});
			if (locked && getActiveCanvasObjects(this.host.requireCanvas("lock an overlay")).includes(indexed.object)) this.discardSelection();
		}
		mutateLayer(id, direction, mutate) {
			return this.mutate({
				id: this.nextMutationId("layer"),
				operationId: "overlay:layer",
				action: "layer",
				objectIds: [id],
				metadata: Object.freeze({ direction }),
				mutate
			});
		}
		nextMutationId(action) {
			return `overlay:${action}:${Date.now()}:${++this.generatedIdSequence}`;
		}
		async prepareGeometry(mutation) {
			var _a;
			const canvas = this.host.requireCanvas("prepare overlay geometry");
			for (const policy of this.policies.values()) if (!policy.supports || policy.supports(mutation)) await ((_a = policy.prepare) === null || _a === void 0 ? void 0 : _a.call(policy, mutation));
			const selectionIds = this.getSelection().ids;
			canvas.discardActiveObject();
			const entries = this.indexedCanvasObjects().map((object) => {
				const indexed = this.byObject.get(object);
				return Object.freeze({
					object,
					persistentId: indexed.persistentId,
					kind: indexed.kind.definition.id,
					transform: captureTransform(object)
				});
			});
			return Object.freeze({
				entries: Object.freeze(entries),
				selectionIds
			});
		}
		async applyGeometry(mutation, prepared, context) {
			if (mutation.kind === "flatten") return;
			const delta = mutation.kind === "crop" ? null : mutation.affineDelta;
			for (const entry of prepared.entries) {
				const policy = this.policies.get(entry.kind);
				if ((policy === null || policy === void 0 ? void 0 : policy.supports) && !policy.supports(mutation)) continue;
				try {
					if (policy === null || policy === void 0 ? void 0 : policy.apply) await policy.apply(entry.object, mutation);
					else if (delta) applyDeltaToObject(entry.object, delta, {
						fabricUtil: this.createFabricUtilAccess(),
						preserveReadableText: (policy === null || policy === void 0 ? void 0 : policy.preserveReadable) === true
					});
				} catch (error) {
					context.warnRecoverable(error, entry.persistentId, entry.kind);
				}
			}
		}
		async synchronizeGeometry(mutation) {
			var _a;
			for (const policy of this.policies.values()) if (!policy.supports || policy.supports(mutation)) await ((_a = policy.synchronize) === null || _a === void 0 ? void 0 : _a.call(policy, mutation));
			this.rebuildIndex();
		}
		rollbackGeometry(prepared) {
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			for (let index = prepared.entries.length - 1; index >= 0; index -= 1) {
				const entry = prepared.entries[index];
				if (!canvas.getObjects().includes(entry.object)) canvas.add(entry.object);
				entry.object.set(entry.transform);
				entry.object.setCoords();
			}
			this.rebuildIndex();
			this.applySelection(prepared.selectionIds);
		}
		async renderExport(targetCanvas, options) {
			var _a;
			this.setPreviewObjectsHidden(false);
			try {
				const overlayOptions = parseExportOptions((_a = options.contributors) === null || _a === void 0 ? void 0 : _a[OVERLAY_STATE_ID]);
				const included = overlayOptions.includeKinds ? new Set(overlayOptions.includeKinds) : null;
				const excluded = overlayOptions.excludeKinds ? new Set(overlayOptions.excludeKinds) : null;
				const objects = this.indexedCanvasObjects().filter((object) => {
					const indexed = this.byObject.get(object);
					const classification = this.classificationFor(indexed);
					if (indexed.kind.definition.persistence.mode === "transient" || object.excludeFromExport) return false;
					if (included && !included.has(classification.kind)) return false;
					if (!included && indexed.kind.definition.exportByDefault === false) return false;
					if (excluded === null || excluded === void 0 ? void 0 : excluded.has(classification.kind)) return false;
					return !classification.hidden || overlayOptions.includeHidden;
				});
				await this.renderObjects(targetCanvas, objects, options);
			} finally {
				this.setPreviewObjectsHidden(true);
			}
		}
		async renderObjects(targetCanvas, objects, options) {
			for (const object of objects) {
				const indexed = this.byObject.get(object);
				if (!indexed) continue;
				const classification = this.classificationFor(indexed);
				const renderer = this.renderers.get(classification.kind);
				if (renderer) await renderer.render({
					source: object,
					targetCanvas,
					options
				});
				else {
					const clone = await object.clone();
					clone.set({ visible: true });
					targetCanvas.add(clone);
				}
			}
		}
		indexObject(object) {
			if (this.byObject.has(object)) return;
			const records = [...this.kinds.values()].sort((left, right) => left.registrationOrder - right.registrationOrder);
			for (const kind of records) {
				let matches = false;
				try {
					matches = kind.definition.classify(object);
				} catch (error) {
					this.host.reportWarning(error, `Overlay kind predicate "${kind.definition.id}" failed.`);
				}
				if (!matches) continue;
				let persistentId = kind.definition.getPersistentId(object);
				if (!persistentId && kind.definition.setPersistentId) {
					persistentId = this.generatePersistentId(kind.definition.id);
					kind.definition.setPersistentId(object, persistentId);
				}
				if (!persistentId || !OVERLAY_ID_PATTERN.test(persistentId)) {
					this.host.reportWarning(/* @__PURE__ */ new Error("Malformed persistent overlay id."), `Overlay kind "${kind.definition.id}" produced an invalid persistent id.`);
					return;
				}
				const duplicate = this.byId.get(persistentId);
				if (duplicate && duplicate.object !== object) {
					this.host.reportWarning(/* @__PURE__ */ new Error(`Duplicate overlay id: ${persistentId}`), `Overlay "${persistentId}" was not indexed because its id is already in use.`);
					return;
				}
				const indexed = {
					object,
					kind,
					persistentId
				};
				this.byId.set(persistentId, indexed);
				this.byObject.set(object, indexed);
				const marked = object;
				marked.editorOverlayKind = kind.definition.id;
				marked.editorOverlayId = persistentId;
				return;
			}
		}
		unindexObject(object) {
			const indexed = this.byObject.get(object);
			if (!indexed) return;
			if (this.byId.get(indexed.persistentId) === indexed) this.byId.delete(indexed.persistentId);
			this.byObject.delete(object);
		}
		rebuildIndex() {
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			const live = new Set(canvas.getObjects());
			for (const indexed of [...this.byId.values()]) if (!live.has(indexed.object)) this.unindexObject(indexed.object);
			for (const object of canvas.getObjects()) this.indexObject(object);
		}
		classificationFor(indexed) {
			const definition = indexed.kind.definition;
			const marked = indexed.object;
			const preview = indexed.preview;
			const hidden = preview ? preview[1] : definition.isHidden ? definition.isHidden(indexed.object) : marked.editorOverlayHidden === true || indexed.object.visible === false;
			return Object.freeze({
				kind: definition.id,
				persistentId: indexed.persistentId,
				ownerPluginId: definition.ownerPluginId,
				hidden,
				locked: definition.isLocked ? definition.isLocked(indexed.object) : marked.editorOverlayLocked === true
			});
		}
		indexedCanvasObjects() {
			return this.host.requireCanvas("inspect overlay order").getObjects().filter((object) => this.byObject.has(object));
		}
		setPreviewObjectsHidden(hidden) {
			for (const target of this.byId.values()) if (target.preview) target.object.visible = hidden ? false : target.preview[0];
		}
		moveRelative(id, delta) {
			const overlays = this.indexedCanvasObjects();
			const current = overlays.indexOf(this.requireIndexed(id).object);
			this.moveToOverlayIndex(id, Math.max(0, Math.min(overlays.length - 1, current + delta)), overlays);
		}
		moveToOverlayIndex(id, target, overlays) {
			if (overlays.length === 0) return;
			const canvas = this.host.requireCanvas("change overlay layer");
			const object = this.requireIndexed(id).object;
			const targetObject = overlays[Math.max(0, Math.min(overlays.length - 1, target))];
			const targetCanvasIndex = canvas.getObjects().indexOf(targetObject);
			const movableCanvas = canvas;
			if (movableCanvas.moveObjectTo) movableCanvas.moveObjectTo(object, targetCanvasIndex);
			else {
				canvas.remove(object);
				canvas.insertAt(targetCanvasIndex, object);
			}
			this.host.requestRender();
		}
		requireIndexed(id) {
			this.assertActive("access an overlay");
			const indexed = this.byId.get(id);
			if (!indexed) throw new CoreRuntimeError(`[ImageEditor] Overlay "${id}" was not found.`);
			return indexed;
		}
		requireKindOwner(kindId, ownerPluginId) {
			const kind = this.kinds.get(kindId);
			if (!kind) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${kindId}" is not registered.`);
			if (kind.definition.ownerPluginId !== ownerPluginId) throw new CoreRuntimeError(`[ImageEditor] Overlay kind "${kindId}" belongs to "${kind.definition.ownerPluginId}", not "${ownerPluginId}".`);
		}
		emitSelection() {
			if (this.disposed || this.host.isDisposed()) return;
			const selection = this.readSelection();
			for (const listener of [...this.selectionListeners]) {
				if (this.host.isDisposed()) break;
				try {
					listener(selection);
				} catch (error) {
					this.host.reportWarning(error, "Overlay selection listener failed.");
				}
			}
		}
		generatePersistentId(kind) {
			var _a, _b, _c;
			let randomId = (_b = (_a = globalThis.crypto) === null || _a === void 0 ? void 0 : _a.randomUUID) === null || _b === void 0 ? void 0 : _b.call(_a);
			if (!randomId && ((_c = globalThis.crypto) === null || _c === void 0 ? void 0 : _c.getRandomValues)) randomId = [...globalThis.crypto.getRandomValues(/* @__PURE__ */ new Uint32Array(4))].map((value) => value.toString(16).padStart(8, "0")).join("");
			return randomId ? `${kind}:${randomId}` : `${kind}:${Date.now().toString(36)}:${++this.generatedIdSequence}:${Math.random().toString(36).slice(2)}`;
		}
		createFabricUtilAccess() {
			return {
				multiplyTransformMatrices: (left, right) => this.host.fabric.util.multiplyTransformMatrices(left, right),
				invertTransform: (matrix) => this.host.fabric.util.invertTransform(matrix),
				qrDecompose: (matrix) => this.host.fabric.util.qrDecompose(matrix),
				Point: this.host.fabric.Point
			};
		}
		assertRuntimeIdentifier(value, label) {
			if (!isRuntimeIdentifier(value)) throw new CoreRuntimeError(`[ImageEditor] Invalid ${label} Runtime ID.`);
		}
		assertOpaqueIdentifier(value, label) {
			if (!OVERLAY_ID_PATTERN.test(value)) throw new CoreRuntimeError(`[ImageEditor] ${label} must be a safe identifier no longer than 128 characters.`);
		}
		assertActive(operation) {
			if (this.disposed) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/foundations/overlay/overlay-state-geometry.js
	function isFinitePoint(value) {
		if (typeof value !== "object" || value === null) return false;
		const point = value;
		return Number.isFinite(point.x) && Number.isFinite(point.y);
	}
	function isOverlayStateBoundsGeometry(value) {
		if (typeof value !== "object" || value === null) return false;
		const geometry = value;
		return geometry.type === "bounds" && Array.isArray(geometry.corners) && geometry.corners.length === 4 && geometry.corners.every(isFinitePoint);
	}
	function captureOverlayStateBounds(object, context) {
		object.setCoords();
		const corners = object.getCoords();
		if (corners.length !== 4) throw new TypeError("Overlay State bounds require four object corners.");
		return Object.freeze({
			type: "bounds",
			corners: Object.freeze(corners.map((point) => Object.freeze(context.toImageNormalized(point))))
		});
	}
	function frameFromCorners(corners) {
		const [topLeft, topRight, , bottomLeft] = corners;
		return [
			topRight.x - topLeft.x,
			topRight.y - topLeft.y,
			bottomLeft.x - topLeft.x,
			bottomLeft.y - topLeft.y,
			topLeft.x,
			topLeft.y
		];
	}
	function cornersMatch(actual, expected, epsilon = 1e-6) {
		const coordinateScale = Math.max(1, ...actual.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]), ...expected.flatMap(({ x, y }) => [Math.abs(x), Math.abs(y)]));
		const tolerance = Math.max(epsilon, coordinateScale * 1e-9);
		return actual.every((point, index) => Math.abs(point.x - expected[index].x) <= tolerance && Math.abs(point.y - expected[index].y) <= tolerance);
	}
	var OverlayStateRestoreError = class extends TypeError {
		constructor(cause, rollbackError) {
			super("Overlay State bounds failed and the original transform could not be restored.");
			Object.defineProperty(this, "cause", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: cause
			});
			Object.defineProperty(this, "rollbackError", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: rollbackError
			});
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OverlayStateRestoreError"
			});
		}
	};
	function restoreOverlayStateBounds(object, geometry, context, fabric) {
		if (!isOverlayStateBoundsGeometry(geometry)) throw new TypeError("Overlay State bounds are malformed.");
		const targetCorners = geometry.corners.map((point) => context.toCanvasPoint(point));
		const fabricUtil = {
			multiplyTransformMatrices: (left, right) => fabric.util.multiplyTransformMatrices(left, right),
			invertTransform: (matrix) => fabric.util.invertTransform(matrix),
			qrDecompose: (matrix) => fabric.util.qrDecompose(matrix),
			Point: fabric.Point
		};
		const originalTransform = {
			left: object.left,
			top: object.top,
			angle: object.angle,
			scaleX: object.scaleX,
			scaleY: object.scaleY,
			skewX: object.skewX,
			skewY: object.skewY,
			flipX: object.flipX,
			flipY: object.flipY
		};
		try {
			for (let attempt = 0; attempt < 8; attempt += 1) {
				object.setCoords();
				const sourceCorners = object.getCoords();
				if (sourceCorners.length !== 4) throw new TypeError("Overlay State bounds require four object corners.");
				if (cornersMatch(sourceCorners, targetCorners)) return;
				const delta = fabricUtil.multiplyTransformMatrices(frameFromCorners(targetCorners), fabricUtil.invertTransform(frameFromCorners(sourceCorners)));
				applyDeltaToObject(object, delta, { fabricUtil });
			}
			object.setCoords();
			if (!cornersMatch(object.getCoords(), targetCorners)) throw new TypeError("Overlay State bounds could not be restored precisely.");
		} catch (error) {
			try {
				object.set(originalTransform);
				object.setCoords();
			} catch (rollbackError) {
				throw new OverlayStateRestoreError(error, rollbackError);
			}
			throw error;
		}
	}
	function objectPointToCanvas(object, point) {
		var _a, _b;
		const offset = object.pathOffset;
		const x = point.x - ((_a = offset === null || offset === void 0 ? void 0 : offset.x) !== null && _a !== void 0 ? _a : 0);
		const y = point.y - ((_b = offset === null || offset === void 0 ? void 0 : offset.y) !== null && _b !== void 0 ? _b : 0);
		const [a, b, c, d, e, f] = object.calcTransformMatrix();
		return Object.freeze({
			x: a * x + c * y + e,
			y: b * x + d * y + f
		});
	}

// dist/esm/foundations/overlay/index.js
	const OVERLAY_CAPABILITY = createCapabilityToken("foundation:overlay", "1.0.0");
	const OVERLAY_REGISTRATION_CAPABILITY = createCapabilityToken("foundation:overlay-registration", "1.0.0");
	const overlayFoundationRef = definePluginRef("foundation:overlay", "1.0.0");
	function createRuntimeApi(controller) {
		const bind = (method) => method.bind(controller);
		const api = {
			list: bind(controller.list),
			getByPersistentId: bind(controller.getByPersistentId),
			classify: bind(controller.classify),
			getStateKind: bind(controller.getStateKind),
			flatten: bind(controller.flatten),
			mutate: bind(controller.mutate),
			add: bind(controller.add),
			addTransient: bind(controller.addTransient),
			replaceTransient: bind(controller.replaceTransient),
			remove: bind(controller.remove),
			removeTransient: bind(controller.removeTransient),
			cancelActiveGesture: bind(controller.cancelActiveGesture),
			waitForIdle: bind(controller.waitForIdle),
			getSelection: bind(controller.getSelection),
			select: bind(controller.select),
			discardSelection: bind(controller.discardSelection),
			onSelectionChange: bind(controller.onSelectionChange),
			hideForPreview: bind(controller.hideForPreview),
			setHidden: bind(controller.setHidden),
			setLocked: bind(controller.setLocked),
			bringForward: bind(controller.bringForward),
			sendBackward: bind(controller.sendBackward),
			bringToFront: bind(controller.bringToFront),
			sendToBack: bind(controller.sendToBack)
		};
		return Object.freeze(api);
	}
	function createRegistrationApi(controller) {
		const bind = (method) => method.bind(controller);
		const registration = {
			registerKind: bind(controller.registerKind),
			registerGeometryPolicy: bind(controller.registerGeometryPolicy),
			registerInteractionPolicy: bind(controller.registerInteractionPolicy),
			registerExportRenderer: bind(controller.registerExportRenderer)
		};
		return Object.freeze(registration);
	}
	function overlayFoundationPlugin() {
		let controller = null;
		return definePlugin({
			ref: overlayFoundationRef,
			manifest: {
				id: overlayFoundationRef.id,
				version: "1.0.0",
				apiVersion: overlayFoundationRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_PRESENTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_STATUS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RASTER_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: MEMENTO_HISTORY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: GEOMETRY_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: IMAGE_RESOURCE_POLICY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: EXPORT_CONTRIBUTION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: DOCUMENT_MUTATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"core:raster-mutation",
					"core:geometry-participant",
					"core:export-contributor"
				]
			},
			setupMode: "sync",
			setup(context) {
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const presentation = context.capabilities.require(CORE_PRESENTATION_CAPABILITY);
				const status = context.capabilities.require(CORE_STATUS_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const raster = context.capabilities.require(RASTER_MUTATION_CAPABILITY);
				const state = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const mementos = context.capabilities.require(MEMENTO_HISTORY_CAPABILITY);
				const geometry = context.capabilities.require(GEOMETRY_MUTATION_CAPABILITY);
				const imageResources = context.capabilities.require(IMAGE_RESOURCE_POLICY_CAPABILITY);
				const exportPort = context.capabilities.require(EXPORT_CONTRIBUTION_CAPABILITY);
				const mutations = context.capabilities.require(DOCUMENT_MUTATION_CAPABILITY);
				const host = Object.freeze({
					...diagnostics,
					...presentation,
					...status,
					...fabricRuntime,
					...canvas,
					...baseImage,
					...render,
					...raster,
					...imageResources,
					canRunOperation: (operationId) => context.tools.canRunOperation(operationId),
					runOperation: (operationId, task) => context.operations.run(operationId, null, () => task())
				});
				context.operations.register({
					id: "overlay:gesture",
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				for (const operationId of [
					"overlay:add",
					"overlay:remove",
					"overlay:set-hidden",
					"overlay:set-locked",
					"overlay:layer"
				]) context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				});
				context.operations.register({
					id: "overlay:transient",
					mode: "busy",
					conflictDomains: ["overlay", "selection"],
					reentrancy: "queue"
				});
				context.operations.register({
					id: "overlay:flatten",
					mode: "mutation",
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				});
				controller = new OverlayFoundationController(host, state, mementos, geometry, mutations, exportPort);
				context.capabilities.provide(OVERLAY_CAPABILITY, createRuntimeApi(controller), { version: OVERLAY_CAPABILITY.version });
				context.capabilities.provide(OVERLAY_REGISTRATION_CAPABILITY, createRegistrationApi(controller), {
					version: OVERLAY_REGISTRATION_CAPABILITY.version,
					requiredPermission: "fabric:custom-class"
				});
				return controller;
			},
			onInit() {
				controller === null || controller === void 0 || controller.attach();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/core/public-types.js
	function isBaseImageObject(object) {
		return !!object && typeof object === "object" && object.editorObjectKind === "baseImage";
	}
	function isMaskObject$1(object) {
		const candidate = object;
		return !!candidate && candidate.editorObjectKind === "mask" && typeof candidate.maskId === "number" && typeof candidate.maskUid === "string" && typeof candidate.maskName === "string";
	}
	function isSessionObject(object) {
		const candidate = object;
		return !!candidate && candidate.editorObjectKind === "session" && typeof candidate.sessionObjectType === "string";
	}

// dist/esm/utils/internal-layer-placement.js
	function isRasterVisualObject(object) {
		return object.editorLayerRole === "rasterVisual";
	}
	function isInternallyMarkedSessionObject(object) {
		return object.editorLayerRole === "session";
	}
	function isPropertyMarkedSessionObject(object) {
		const candidate = object;
		return candidate.isCropRect === true || candidate.maskLabel === true || candidate.isMosaicPreview === true;
	}
	function moveObjectTo(canvas, object, index) {
		const canvasWithLayerApi = canvas;
		if (typeof canvasWithLayerApi.moveObjectTo === "function") {
			canvasWithLayerApi.moveObjectTo(object, index);
			return;
		}
		try {
			canvas.remove(object);
			canvas.insertAt(index, object);
		} catch {
			canvas.add(object);
		}
	}
	function ensureOnCanvas(canvas, object) {
		if (!canvas.getObjects().includes(object)) canvas.add(object);
	}
	function withoutObject(canvas, object) {
		return canvas.getObjects().filter((candidate) => candidate !== object);
	}
	function findFirstSessionIndex(objects) {
		return objects.findIndex((object) => isSessionObject(object) || isInternallyMarkedSessionObject(object) || isPropertyMarkedSessionObject(object));
	}
	function markRasterVisualObject(object) {
		const rasterVisual = object;
		rasterVisual.editorLayerRole = "rasterVisual";
		return rasterVisual;
	}
	function placeRasterVisualObject(canvas, rasterVisual) {
		const markedVisual = markRasterVisualObject(rasterVisual);
		ensureOnCanvas(canvas, markedVisual);
		const objects = withoutObject(canvas, markedVisual);
		moveObjectTo(canvas, markedVisual, objects.filter(isBaseImageObject).length + objects.filter(isRasterVisualObject).length);
	}
	function placeMaskObject(canvas, mask) {
		ensureOnCanvas(canvas, mask);
		const objects = withoutObject(canvas, mask);
		const firstSessionIndex = findFirstSessionIndex(objects);
		moveObjectTo(canvas, mask, firstSessionIndex === -1 ? objects.length : firstSessionIndex);
	}
	function markSessionObject(object, sessionObjectType) {
		const sessionObject = object;
		sessionObject.editorObjectKind = "session";
		sessionObject.sessionObjectType = sessionObjectType;
		return sessionObject;
	}
	function placeSessionObject(canvas, sessionObject) {
		sessionObject.editorLayerRole = "session";
		ensureOnCanvas(canvas, sessionObject);
		moveObjectTo(canvas, sessionObject, withoutObject(canvas, sessionObject).length);
	}

// dist/esm/foundations/annotation/annotation-geometry.js
	function applyAnnotationGeometry(object, mutation, fabricModule, preserveReadable) {
		if (mutation.kind !== "transform" || !mutation.affineDelta) return;
		applyDeltaToObject(object, [...mutation.affineDelta], {
			preserveReadableText: preserveReadable,
			fabricUtil: {
				multiplyTransformMatrices: (left, right) => fabricModule.util.multiplyTransformMatrices(left, right),
				invertTransform: (matrix) => fabricModule.util.invertTransform(matrix),
				qrDecompose: (matrix) => fabricModule.util.qrDecompose(matrix),
				Point: fabricModule.Point
			}
		});
	}

// dist/esm/foundations/annotation/annotation-errors.js
	var AnnotationError = class extends Error {
		constructor(message) {
			super(`[ImageEditor] ${message}`);
			this.name = "AnnotationError";
		}
	};
	var AnnotationValidationError = class extends AnnotationError {
		constructor(message) {
			super(message);
			this.name = "AnnotationValidationError";
		}
	};
	var AnnotationNotFoundError = class extends AnnotationError {
		constructor(message) {
			super(message);
			this.name = "AnnotationNotFoundError";
		}
	};

// dist/esm/foundations/annotation/annotation-metadata.js
	const MAX_ANNOTATION_NAME_LENGTH = 128;
	const MAX_ANNOTATION_METADATA_DEPTH = 4;
	const MAX_ANNOTATION_METADATA_KEYS = 32;
	const MAX_ANNOTATION_METADATA_STRING_BYTES = 8192;
	const normalizedMetadata = /* @__PURE__ */ new WeakSet();
	let textEncoder;
	function isPlainRecord$7(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function cloneMetadataValue(value, depth, budget) {
		if (value === null || typeof value === "boolean") return value;
		if (typeof value === "number") {
			if (!Number.isFinite(value)) throw new AnnotationValidationError("Annotation metadata numbers must be finite.");
			return value;
		}
		if (typeof value === "string") {
			budget.stringBytes += (textEncoder !== null && textEncoder !== void 0 ? textEncoder : textEncoder = new TextEncoder()).encode(value).byteLength;
			if (budget.stringBytes > 8192) throw new AnnotationValidationError("Annotation metadata string data is too large.");
			return value;
		}
		if (typeof value !== "object" || value === null) throw new AnnotationValidationError("Annotation metadata must be JSON-serializable.");
		if (depth >= 4) throw new AnnotationValidationError("Annotation metadata is nested too deeply.");
		if (budget.ancestors.has(value)) throw new AnnotationValidationError("Annotation metadata cannot contain cycles.");
		budget.ancestors.add(value);
		try {
			if (Array.isArray(value)) {
				if (value.length > 32) throw new AnnotationValidationError("Annotation metadata arrays are too large.");
				return Object.freeze(value.map((entry) => cloneMetadataValue(entry, depth + 1, budget)));
			}
			if (!isPlainRecord$7(value)) throw new AnnotationValidationError("Annotation metadata objects must be plain.");
			const entries = Object.entries(value);
			budget.keyCount += entries.length;
			if (budget.keyCount > 32) throw new AnnotationValidationError("Annotation metadata contains too many keys.");
			const clone = {};
			for (const [key, entry] of entries) {
				if (isUnsafeObjectKey(key) || key.length === 0 || key.length > 128) throw new AnnotationValidationError("Annotation metadata contains an unsafe key.");
				budget.stringBytes += (textEncoder !== null && textEncoder !== void 0 ? textEncoder : textEncoder = new TextEncoder()).encode(key).byteLength;
				clone[key] = cloneMetadataValue(entry, depth + 1, budget);
			}
			return Object.freeze(clone);
		} finally {
			budget.ancestors.delete(value);
		}
	}
	function normalizeAnnotationName(value, fallback) {
		const candidate = value === void 0 ? fallback : value;
		if (typeof candidate !== "string" || candidate.length === 0 || candidate.trim() !== candidate || candidate.length > 128) throw new AnnotationValidationError(`Annotation name must be a trimmed string of at most ${128} characters.`);
		return candidate;
	}
	function normalizeAnnotationMetadata(value = {}) {
		if (!isPlainRecord$7(value)) throw new AnnotationValidationError("Annotation metadata must be a plain object.");
		if (normalizedMetadata.has(value)) return value;
		const result = cloneMetadataValue(value, 0, {
			keyCount: 0,
			stringBytes: 0,
			ancestors: /* @__PURE__ */ new Set()
		});
		normalizedMetadata.add(result);
		return result;
	}
	function isValidAnnotationMetadata(value) {
		try {
			normalizeAnnotationMetadata(value);
			return true;
		} catch {
			return false;
		}
	}

// dist/esm/foundations/annotation/annotation-presentation-manager.js
	const DEFAULT_LOCK_INDICATOR = Object.freeze({
		size: 16,
		offset: 3,
		backgroundColor: "#111827",
		iconColor: "#ffffff"
	});
	function isPlainRecord$6(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function finiteRange$2(value, label, minimum, maximum) {
		if (value === void 0) return void 0;
		if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) throw new AnnotationValidationError(`${label} must be a finite number from ${minimum} through ${maximum}.`);
		return value;
	}
	function color(value, label) {
		if (value === void 0) return void 0;
		if (typeof value !== "string" || value.length === 0 || value.length > 256) throw new AnnotationValidationError(`${label} must be a non-empty CSS color string.`);
		return value;
	}
	function nullableColor(value, label) {
		if (value === null) return null;
		return color(value, label);
	}
	function resolveHoverStyle(value) {
		if (value === void 0 || value === false) return false;
		if (!isPlainRecord$6(value)) throw new AnnotationValidationError("Annotation hoverStyle must be an object or false.");
		const allowed = /* @__PURE__ */ new Set([
			"fill",
			"opacity",
			"stroke",
			"strokeWidth"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation hoverStyle contains unknown keys.");
		return Object.freeze({
			...value.fill !== void 0 ? { fill: nullableColor(value.fill, "Annotation hover fill") } : {},
			...value.opacity !== void 0 ? { opacity: finiteRange$2(value.opacity, "Annotation hover opacity", 0, 1) } : {},
			...value.stroke !== void 0 ? { stroke: nullableColor(value.stroke, "Annotation hover stroke") } : {},
			...value.strokeWidth !== void 0 ? { strokeWidth: finiteRange$2(value.strokeWidth, "Annotation hover strokeWidth", 0, 256) } : {}
		});
	}
	function resolveControlStyle(value) {
		if (value === void 0) return Object.freeze({});
		if (!isPlainRecord$6(value)) throw new AnnotationValidationError("Annotation controlStyle must be an object.");
		const allowed = /* @__PURE__ */ new Set([
			"borderColor",
			"cornerColor",
			"cornerStrokeColor",
			"cornerSize",
			"touchCornerSize",
			"transparentCorners",
			"padding"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation controlStyle contains unknown keys.");
		if (value.transparentCorners !== void 0 && typeof value.transparentCorners !== "boolean") throw new AnnotationValidationError("Annotation controlStyle.transparentCorners must be boolean.");
		return Object.freeze({
			...value.borderColor !== void 0 ? { borderColor: color(value.borderColor, "Annotation borderColor") } : {},
			...value.cornerColor !== void 0 ? { cornerColor: color(value.cornerColor, "Annotation cornerColor") } : {},
			...value.cornerStrokeColor !== void 0 ? { cornerStrokeColor: color(value.cornerStrokeColor, "Annotation cornerStrokeColor") } : {},
			...value.cornerSize !== void 0 ? { cornerSize: finiteRange$2(value.cornerSize, "Annotation cornerSize", 1, 128) } : {},
			...value.touchCornerSize !== void 0 ? { touchCornerSize: finiteRange$2(value.touchCornerSize, "Annotation touchCornerSize", 1, 256) } : {},
			...value.transparentCorners === void 0 ? {} : { transparentCorners: value.transparentCorners },
			...value.padding !== void 0 ? { padding: finiteRange$2(value.padding, "Annotation control padding", 0, 128) } : {}
		});
	}
	function resolveLabel(value) {
		var _a, _b;
		if (value === void 0 || value === false) return false;
		if (!isPlainRecord$6(value)) throw new AnnotationValidationError("Annotation label must be an object or false.");
		const allowed = /* @__PURE__ */ new Set([
			"showOn",
			"offset",
			"getText",
			"textOptions"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation label contains unknown keys.");
		if (value.showOn !== void 0 && value.showOn !== "selected" && value.showOn !== "always") throw new AnnotationValidationError("Annotation label.showOn must be selected or always.");
		if (value.getText !== void 0 && typeof value.getText !== "function") throw new AnnotationValidationError("Annotation label.getText must be a function.");
		if (value.textOptions !== void 0 && !isPlainRecord$6(value.textOptions)) throw new AnnotationValidationError("Annotation label.textOptions must be an object.");
		return Object.freeze({
			showOn: (_a = value.showOn) !== null && _a !== void 0 ? _a : "selected",
			offset: (_b = finiteRange$2(value.offset, "Annotation label offset", 0, 256)) !== null && _b !== void 0 ? _b : 3,
			...value.getText ? { getText: value.getText } : {},
			...value.textOptions ? { textOptions: Object.freeze({ ...value.textOptions }) } : {}
		});
	}
	function resolveLockIndicator(value) {
		var _a, _b, _c, _d;
		if (value === false) return false;
		if (value !== void 0 && !isPlainRecord$6(value)) throw new AnnotationValidationError("Annotation lockIndicator must be an object or false.");
		const config = value !== null && value !== void 0 ? value : {};
		const allowed = /* @__PURE__ */ new Set([
			"size",
			"offset",
			"backgroundColor",
			"iconColor"
		]);
		if (Object.keys(config).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation lockIndicator contains unknown keys.");
		return Object.freeze({
			size: (_a = finiteRange$2(config.size, "Annotation lock indicator size", 8, 64)) !== null && _a !== void 0 ? _a : DEFAULT_LOCK_INDICATOR.size,
			offset: (_b = finiteRange$2(config.offset, "Annotation lock indicator offset", 0, 64)) !== null && _b !== void 0 ? _b : DEFAULT_LOCK_INDICATOR.offset,
			backgroundColor: (_c = color(config.backgroundColor, "Annotation lock indicator backgroundColor")) !== null && _c !== void 0 ? _c : DEFAULT_LOCK_INDICATOR.backgroundColor,
			iconColor: (_d = color(config.iconColor, "Annotation lock indicator iconColor")) !== null && _d !== void 0 ? _d : DEFAULT_LOCK_INDICATOR.iconColor
		});
	}
	function resolveAnnotationPresentationOptions(options) {
		return Object.freeze({
			exportByDefault: options.exportByDefault !== false,
			hoverStyle: resolveHoverStyle(options.hoverStyle),
			controlStyle: resolveControlStyle(options.controlStyle),
			label: resolveLabel(options.label),
			lockIndicator: resolveLockIndicator(options.lockIndicator)
		});
	}
	var AnnotationPresentationManager = class {
		constructor(host, options, describe, isSelected) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "describe", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: describe
			});
			Object.defineProperty(this, "isSelected", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: isSelected
			});
			Object.defineProperty(this, "labels", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "lockIndicators", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "hoverBindings", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
		}
		withBaseStyle(object, task) {
			const binding = this.suspendHover(object);
			try {
				return task();
			} finally {
				this.resumeHover(object, binding);
			}
		}
		async withBaseStyleAsync(object, task) {
			const binding = this.suspendHover(object);
			try {
				return await task();
			} finally {
				this.resumeHover(object, binding);
			}
		}
		synchronize(object) {
			const descriptor = this.describe(object);
			if (!descriptor) return;
			this.applyControlStyle(object);
			this.ensureHoverBinding(object);
			if (descriptor.hidden || descriptor.locked) this.restoreHover(object);
			this.synchronizeLabel(object, descriptor);
			this.synchronizeLockIndicator(object, descriptor);
			this.host.requestRender();
		}
		synchronizeAll(objects) {
			const live = new Set(objects);
			for (const object of [...this.labels.keys()]) if (!live.has(object)) this.removeFor(object);
			for (const object of [...this.lockIndicators.keys()]) if (!live.has(object)) this.removeFor(object);
			for (const object of [...this.hoverBindings.keys()]) if (!live.has(object)) this.removeFor(object);
			for (const object of objects) this.synchronize(object);
		}
		removeFor(object) {
			this.removePresentation(this.labels, object);
			this.removePresentation(this.lockIndicators, object);
			this.detachHoverBinding(object);
		}
		reset() {
			for (const object of /* @__PURE__ */ new Set([
				...this.labels.keys(),
				...this.lockIndicators.keys(),
				...this.hoverBindings.keys()
			])) this.removeFor(object);
			this.host.requestRender();
		}
		applyControlStyle(object) {
			if (Object.keys(this.options.controlStyle).length === 0) return;
			object.set(this.options.controlStyle);
			object.setCoords();
		}
		ensureHoverBinding(object) {
			const style = this.options.hoverStyle;
			if (style === false || this.hoverBindings.has(object)) return;
			const binding = {
				hovered: false,
				original: null,
				over: () => {
					if (object.editorOverlayHidden || object.editorOverlayLocked) return;
					binding.hovered = true;
					if (binding.original) return;
					binding.original = this.captureHoverProperties(object, style);
					object.set(style);
					object.setCoords();
					this.host.requestRender();
				},
				out: () => {
					binding.hovered = false;
					this.restoreHover(object);
					this.host.requestRender();
				}
			};
			object.on("mouseover", binding.over);
			object.on("mouseout", binding.out);
			this.hoverBindings.set(object, binding);
		}
		restoreHover(object) {
			const binding = this.hoverBindings.get(object);
			if (!(binding === null || binding === void 0 ? void 0 : binding.original)) return;
			object.set(binding.original);
			object.setCoords();
			binding.original = null;
		}
		suspendHover(object) {
			const binding = this.hoverBindings.get(object);
			if (!(binding === null || binding === void 0 ? void 0 : binding.original)) return null;
			object.set(binding.original);
			object.setCoords();
			binding.original = null;
			return binding;
		}
		resumeHover(object, binding) {
			if (!binding || this.hoverBindings.get(object) !== binding || binding.original) return;
			if (object.editorOverlayHidden || object.editorOverlayLocked) {
				binding.hovered = false;
				return;
			}
			if (!binding.hovered) return;
			const style = this.options.hoverStyle;
			if (style === false) return;
			binding.original = this.captureHoverProperties(object, style);
			object.set(style);
			object.setCoords();
			this.host.requestRender();
		}
		captureHoverProperties(object, style) {
			return Object.freeze({
				..."fill" in style ? { fill: object.fill } : {},
				..."opacity" in style ? { opacity: object.opacity } : {},
				..."stroke" in style ? { stroke: object.stroke } : {},
				..."strokeWidth" in style ? { strokeWidth: object.strokeWidth } : {}
			});
		}
		detachHoverBinding(object) {
			const binding = this.hoverBindings.get(object);
			if (!binding) return;
			binding.hovered = false;
			this.restoreHover(object);
			object.off("mouseover", binding.over);
			object.off("mouseout", binding.out);
			this.hoverBindings.delete(object);
		}
		synchronizeLabel(object, descriptor) {
			var _a, _b;
			const config = this.options.label;
			if (config === false) {
				this.removePresentation(this.labels, object);
				return;
			}
			if (!(!descriptor.hidden && (config.showOn === "always" || this.isSelected(descriptor.id)))) {
				this.removePresentation(this.labels, object);
				return;
			}
			let label = this.labels.get(object);
			const text = this.labelText(config, descriptor);
			if (!label) {
				label = markSessionObject(new this.host.fabric.FabricText(text, {
					fontFamily: "monospace",
					fontSize: 12,
					fill: "#ffffff",
					backgroundColor: "rgba(0, 0, 0, 0.75)",
					...(_a = config.textOptions) !== null && _a !== void 0 ? _a : {},
					originX: "left",
					originY: "top",
					selectable: false,
					evented: false,
					hasControls: false,
					excludeFromExport: true
				}), "annotationLabel");
				this.markPresentation(label, descriptor.id);
				this.labels.set(object, label);
				placeSessionObject(this.host.requireCanvas("show an Annotation label"), label);
			} else if (label.text !== text) label.set({ text });
			const bounds = object.getBoundingRect();
			label.set({
				left: bounds.left,
				top: Math.max(0, bounds.top - label.getScaledHeight() - ((_b = config.offset) !== null && _b !== void 0 ? _b : 3)),
				visible: true
			});
			label.setCoords();
		}
		labelText(config, descriptor) {
			if (!config.getText) return descriptor.name;
			try {
				const value = config.getText(descriptor);
				return typeof value === "string" ? value : descriptor.name;
			} catch (error) {
				this.host.reportWarning(error, "Annotation label.getText callback failed.");
				return descriptor.name;
			}
		}
		synchronizeLockIndicator(object, descriptor) {
			const config = this.options.lockIndicator;
			if (config === false || descriptor.hidden || !descriptor.locked) {
				this.removePresentation(this.lockIndicators, object);
				return;
			}
			let indicator = this.lockIndicators.get(object);
			if (!indicator) {
				indicator = this.createLockIndicator(config, descriptor.id);
				this.lockIndicators.set(object, indicator);
				placeSessionObject(this.host.requireCanvas("show an Annotation lock indicator"), indicator);
			}
			const bounds = object.getBoundingRect();
			indicator.set({
				left: Math.max(0, bounds.left + bounds.width - config.size - config.offset),
				top: Math.max(0, bounds.top + config.offset),
				visible: true
			});
			indicator.setCoords();
		}
		createLockIndicator(config, ownerId) {
			const strokeWidth = Math.max(1, config.size / 10);
			const shackle = new this.host.fabric.Rect({
				left: config.size * .27,
				top: strokeWidth / 2,
				width: config.size * .46,
				height: config.size * .52,
				rx: config.size * .2,
				ry: config.size * .2,
				fill: "transparent",
				stroke: config.iconColor,
				strokeWidth,
				selectable: false,
				evented: false
			});
			const body = new this.host.fabric.Rect({
				left: strokeWidth / 2,
				top: config.size * .42,
				width: config.size - strokeWidth,
				height: config.size * .55,
				rx: config.size * .1,
				ry: config.size * .1,
				fill: config.backgroundColor,
				stroke: config.iconColor,
				strokeWidth,
				selectable: false,
				evented: false
			});
			const keyhole = new this.host.fabric.Circle({
				left: config.size * .44,
				top: config.size * .6,
				radius: config.size * .07,
				fill: config.iconColor,
				selectable: false,
				evented: false
			});
			const group = markSessionObject(new this.host.fabric.Group([
				shackle,
				body,
				keyhole
			], {
				originX: "left",
				originY: "top",
				selectable: false,
				evented: false,
				hasControls: false,
				excludeFromExport: true
			}), "annotationLockIndicator");
			this.markPresentation(group, ownerId);
			return group;
		}
		markPresentation(object, ownerId) {
			const presentation = object;
			presentation.annotationPresentation = true;
			presentation.annotationOwnerId = ownerId;
		}
		removePresentation(collection, owner) {
			const presentation = collection.get(owner);
			if (!presentation) return;
			collection.delete(owner);
			const canvas = this.host.getCanvas();
			if (canvas === null || canvas === void 0 ? void 0 : canvas.getObjects().includes(presentation)) canvas.remove(presentation);
			presentation.dispose();
		}
	};
	function isAnnotationPresentationObject(object) {
		return object.annotationPresentation === true;
	}

// dist/esm/foundations/annotation/annotation-runtime-state.js
	function booleanOr(value, fallback) {
		return typeof value === "boolean" ? value : fallback;
	}
	function captureAnnotationInteraction(object) {
		return Object.freeze({
			selectable: booleanOr(object.editorAnnotationSelectable, object.selectable !== false),
			evented: booleanOr(object.editorAnnotationEvented, object.evented !== false),
			hasControls: booleanOr(object.editorAnnotationHasControls, object.hasControls !== false),
			...typeof object.editorAnnotationEditable === "boolean" || typeof object.editable === "boolean" ? { editable: booleanOr(object.editorAnnotationEditable, object.editable !== false) } : {}
		});
	}
	function applyAnnotationInteraction(object, interaction) {
		object.editorAnnotationSelectable = interaction.selectable;
		object.editorAnnotationEvented = interaction.evented;
		object.editorAnnotationHasControls = interaction.hasControls;
		if (typeof interaction.editable === "boolean") object.editorAnnotationEditable = interaction.editable;
		synchronizeAnnotationRuntimeState(object);
	}
	function synchronizeAnnotationRuntimeState(object) {
		const hidden = object.editorOverlayHidden === true;
		const locked = object.editorOverlayLocked === true;
		const interaction = captureAnnotationInteraction(object);
		object.set({
			visible: !hidden,
			selectable: locked ? false : interaction.selectable,
			evented: locked ? false : interaction.evented,
			hasControls: locked ? false : interaction.hasControls,
			lockMovementX: locked,
			lockMovementY: locked,
			lockScalingX: locked,
			lockScalingY: locked,
			lockRotation: locked
		});
		if (typeof interaction.editable === "boolean") object.editable = locked ? false : interaction.editable;
		object.setCoords();
	}

// dist/esm/foundations/annotation/annotation-controller.js
	const ANNOTATION_FOUNDATION_ID = "foundation:annotation";
	const ANNOTATION_PREVIEW_KIND = "annotation:preview";
	const FEATURE_KIND_PATTERN = /^annotation:[a-z][a-z0-9-]{0,63}$/;
	const IDENTIFIER_PATTERN = /^[A-Za-z0-9@][A-Za-z0-9@._:/-]{0,127}$/;
	const DEFAULT_MAX_ANNOTATION_COUNT = 2e3;
	const HARD_MAX_ANNOTATION_COUNT = 1e4;
	function isPlainRecord$5(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function isInteractionState(value) {
		if (!isPlainRecord$5(value)) return false;
		return Object.keys(value).every((key) => [
			"selectable",
			"evented",
			"hasControls",
			"editable"
		].includes(key)) && typeof value.selectable === "boolean" && typeof value.evented === "boolean" && typeof value.hasControls === "boolean" && (value.editable === void 0 || typeof value.editable === "boolean");
	}
	function isEnvelopeShape(value) {
		if (!isPlainRecord$5(value)) return false;
		return Object.keys(value).every((key) => [
			"version",
			"name",
			"metadata",
			"interaction",
			"feature"
		].includes(key)) && value.version === 1 && typeof value.name === "string" && isValidAnnotationMetadata(value.metadata) && isInteractionState(value.interaction) && "feature" in value;
	}
	function equalMetadata(left, right) {
		if (Object.is(left, right)) return true;
		if (Array.isArray(left) && Array.isArray(right)) return left.length === right.length && left.every((entry, index) => equalMetadata(entry, right[index]));
		if (isPlainRecord$5(left) && isPlainRecord$5(right)) {
			const leftKeys = Object.keys(left).sort();
			const rightKeys = Object.keys(right).sort();
			return leftKeys.length === rightKeys.length && leftKeys.every((key, index) => key === rightKeys[index] && equalMetadata(left[key], right[key]));
		}
		return false;
	}
	function freezeEnvelope(object, feature) {
		return Object.freeze({
			version: 1,
			name: normalizeAnnotationName(object.editorAnnotationName),
			metadata: normalizeAnnotationMetadata(object.editorAnnotationMetadata),
			interaction: captureAnnotationInteraction(object),
			feature
		});
	}
	function isStateData(value) {
		return isPlainRecord$5(value) && Object.keys(value).every((key) => [
			"version",
			"name",
			"interaction",
			"feature"
		].includes(key)) && value.version === 1 && typeof value.name === "string" && isInteractionState(value.interaction) && Object.prototype.hasOwnProperty.call(value, "feature");
	}
	function validateBoolean$1(value, label) {
		if (value === void 0) return void 0;
		if (typeof value !== "boolean") throw new AnnotationValidationError(`${label} must be boolean.`);
		return value;
	}
	function normalizeSharedUpdate(value) {
		if (!isPlainRecord$5(value)) throw new AnnotationValidationError("Annotation update must be a plain object.");
		const allowed = /* @__PURE__ */ new Set([
			"name",
			"metadata",
			"hidden",
			"locked"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation update contains unknown keys.");
		return Object.freeze({
			...value.name !== void 0 ? { name: normalizeAnnotationName(value.name) } : {},
			...value.metadata !== void 0 ? { metadata: normalizeAnnotationMetadata(value.metadata) } : {},
			...value.hidden !== void 0 ? { hidden: validateBoolean$1(value.hidden, "Annotation hidden state") } : {},
			...value.locked !== void 0 ? { locked: validateBoolean$1(value.locked, "Annotation locked state") } : {}
		});
	}
	function validateStringList(value, label) {
		if (value === void 0) return void 0;
		if (!Array.isArray(value) || value.length > 2e3 || value.some((entry) => typeof entry !== "string" || entry.length === 0 || entry.length > 128 || entry.trim() !== entry)) throw new AnnotationValidationError(`${label} is invalid.`);
		return Object.freeze([...new Set(value)]);
	}
	var AnnotationController = class {
		constructor(host, overlay, options, state) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "overlay", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: overlay
			});
			Object.defineProperty(this, "features", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "registrations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "maxAnnotationCount", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "listOrder", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "presentationOptions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "presentations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "generatedIdSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "lastInteractionId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "presentationDescriptors", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "removeObjectListener", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			const configuredLimit = options.maxAnnotationCount;
			if (configuredLimit !== void 0 && (!Number.isSafeInteger(configuredLimit) || configuredLimit <= 0 || configuredLimit > HARD_MAX_ANNOTATION_COUNT)) throw new AnnotationValidationError(`Annotation count limit must be an integer from 1 to ${HARD_MAX_ANNOTATION_COUNT}.`);
			this.maxAnnotationCount = configuredLimit !== null && configuredLimit !== void 0 ? configuredLimit : DEFAULT_MAX_ANNOTATION_COUNT;
			this.listOrder = options.listOrder === "back-to-front" ? "back-to-front" : "front-to-back";
			this.presentationOptions = resolveAnnotationPresentationOptions(options);
			this.presentations = new AnnotationPresentationManager(host, this.presentationOptions, (object) => this.describePresentationOwner(object), (id) => this.overlay.getSelection().ids.includes(id));
			this.registrations.push(overlay.registerKind({
				id: ANNOTATION_PREVIEW_KIND,
				exportByDefault: false,
				ownerPluginId: ANNOTATION_FOUNDATION_ID,
				classify: (object) => object.editorAnnotationPreviewOwner !== void 0 && object.editorOverlayKind === ANNOTATION_PREVIEW_KIND,
				getPersistentId: (object) => {
					var _a;
					return (_a = object.editorAnnotationPreviewId) !== null && _a !== void 0 ? _a : null;
				},
				setPersistentId: (object, id) => {
					const preview = object;
					preview.editorAnnotationPreviewId = id;
					preview.editorOverlayId = id;
				},
				persistence: { mode: "transient" }
			}));
			if (state) this.registrations.push(state.registerTransientObject(ANNOTATION_FOUNDATION_ID, (object) => isAnnotationPresentationObject(object)));
			this.registrations.push(overlay.onSelectionChange(() => {
				this.synchronizePresentations();
				this.emitStatus();
			}));
		}
		list(query = {}) {
			this.assertActive("list Annotations");
			const normalized = this.normalizeQuery(query);
			const objects = this.overlay.list(normalized);
			const selected = new Set(this.overlay.getSelection().ids);
			const allLayers = new Map(this.persistentOverlayObjects().map((object, index) => [object, index]));
			const descriptors = objects.filter((object) => this.isAnnotationObject(object)).map((object) => {
				var _a;
				return this.describe(object, selected, (_a = allLayers.get(object)) !== null && _a !== void 0 ? _a : -1);
			});
			if (this.listOrder === "front-to-back") descriptors.reverse();
			return Object.freeze(descriptors);
		}
		get(id) {
			this.assertIdentifier(id, "Annotation id");
			const object = this.overlay.getByPersistentId(id);
			if (!object || !this.isAnnotationObject(object)) return null;
			return this.describe(object, new Set(this.overlay.getSelection().ids), this.persistentOverlayObjects().indexOf(object));
		}
		async update(id, patch) {
			const object = this.requireAnnotation(id);
			const normalized = normalizeSharedUpdate(patch);
			if (!this.hasSharedUpdate(object, normalized)) return;
			await this.overlay.mutate({
				id: this.nextMutationId("update"),
				operationId: "annotation:update",
				action: "programmatic",
				objectIds: [id],
				metadata: Object.freeze({ annotationKind: object.editorAnnotationKind }),
				mutate: () => this.applySharedUpdate(object, normalized),
				synchronize: () => this.emitStatus()
			});
		}
		async remove(id) {
			await this.removeFeatures({
				ids: [id],
				operationId: "annotation:remove"
			});
		}
		async removeAll(options = {}) {
			var _a, _b;
			const { force, query } = this.normalizeRemoveAllOptions(options);
			const ids = this.list({
				...query,
				includeHidden: (_a = query.includeHidden) !== null && _a !== void 0 ? _a : true,
				includeLocked: (_b = query.includeLocked) !== null && _b !== void 0 ? _b : true
			}).filter((entry) => force || !entry.locked).map((entry) => entry.id);
			await this.removeFeatures({
				ids,
				operationId: "annotation:remove-all"
			});
		}
		async select(ids) {
			var _a;
			const normalized = (_a = validateStringList(ids, "Annotation selection")) !== null && _a !== void 0 ? _a : [];
			for (const id of normalized) {
				const descriptor = this.get(id);
				if (!descriptor) throw new AnnotationNotFoundError(`Annotation "${id}" was not found.`);
				if (descriptor.hidden || descriptor.locked) throw new AnnotationValidationError(`Annotation "${id}" cannot be selected while hidden or locked.`);
			}
			this.overlay.select(normalized);
		}
		async clearSelection() {
			this.overlay.discardSelection();
		}
		bringForward(id) {
			return this.moveLayer(id, "forward");
		}
		sendBackward(id) {
			return this.moveLayer(id, "backward");
		}
		bringToFront(id) {
			return this.moveLayer(id, "front");
		}
		sendToBack(id) {
			return this.moveLayer(id, "back");
		}
		async flatten(query = {}, options = {}) {
			const matches = this.list({
				...query,
				includeLocked: true
			});
			if (matches.length === 0) return;
			await this.overlay.flatten({
				ids: matches.map((entry) => entry.id),
				kinds: [...this.features.keys()],
				includeHidden: query.includeHidden === true,
				includeLocked: true
			}, options);
			this.emitStatus();
		}
		subscribe(listener) {
			this.assertActive("subscribe to Annotation status");
			if (typeof listener !== "function") throw new AnnotationValidationError("Annotation listener must be a function.");
			this.listeners.add(listener);
			return createDisposable(() => {
				this.listeners.delete(listener);
			});
		}
		registerFeature(definition) {
			this.assertActive("register an Annotation Feature");
			this.validateFeatureDefinition(definition);
			if (this.features.has(definition.kind)) throw new AnnotationError(`Annotation Feature "${definition.kind}" is already registered.`);
			const normalizedDefinition = Object.freeze({ ...definition });
			const registrations = [];
			try {
				registrations.push(this.overlay.registerKind(this.buildOverlayKindDefinition(normalizedDefinition)));
				registrations.push(this.overlay.registerGeometryPolicy(this.buildGeometryPolicy(normalizedDefinition)));
				registrations.push(this.overlay.registerExportRenderer(this.buildExportRenderer(normalizedDefinition)));
				registrations.push(this.overlay.registerInteractionPolicy(this.buildInteractionPolicy(normalizedDefinition)));
			} catch (error) {
				this.disposeRegistrations(registrations);
				throw error;
			}
			const record = Object.freeze({
				definition: normalizedDefinition,
				registrations: Object.freeze(registrations)
			});
			this.features.set(normalizedDefinition.kind, record);
			return createDisposable(() => {
				if (this.features.get(normalizedDefinition.kind) !== record) return;
				this.features.delete(normalizedDefinition.kind);
				this.disposeRegistrations(registrations);
				this.synchronizePresentations();
				this.emitStatus();
			});
		}
		async create(request) {
			this.assertActive("create an Annotation");
			const feature = this.requireFeature(request.kind);
			this.assertIdentifier(request.operationId, "Annotation operation id");
			if (this.list({
				includeHidden: true,
				includeLocked: true
			}).length >= this.maxAnnotationCount) throw new AnnotationValidationError("Annotation count limit was reached.");
			const object = request.object;
			object.editorAnnotationKind = request.kind;
			if (!feature.definition.classify(object)) throw new AnnotationValidationError(`Annotation object does not satisfy Feature "${request.kind}".`);
			const id = this.createAnnotationId();
			object.editorOverlayId = id;
			object.editorAnnotationName = normalizeAnnotationName(request.name);
			object.editorAnnotationMetadata = normalizeAnnotationMetadata(request.metadata);
			object.editorOverlayHidden = request.hidden === true;
			object.editorOverlayLocked = request.locked === true;
			applyAnnotationInteraction(object, captureAnnotationInteraction(object));
			const canvas = this.host.requireCanvas("create an Annotation");
			await this.overlay.mutate({
				id: this.nextMutationId("create"),
				operationId: request.operationId,
				action: "create",
				metadata: Object.freeze({ annotationKind: request.kind }),
				mutate: () => canvas.add(object),
				affectedObjects: () => [object],
				synchronize: () => {
					if (request.select !== false && !object.editorOverlayHidden && !object.editorOverlayLocked) this.overlay.select([id]);
					this.emitStatus();
				}
			});
			this.synchronizePresentations();
			return id;
		}
		async updateFeature(request) {
			this.assertIdentifier(request.operationId, "Annotation operation id");
			const feature = this.requireFeature(request.kind).definition;
			const object = this.requireAnnotation(request.id, request.kind);
			const normalizedFeaturePatch = feature.normalizeUpdate ? feature.normalizeUpdate(request.patch) : request.patch;
			const normalizedShared = request.shared ? normalizeSharedUpdate(request.shared) : Object.freeze({});
			const featureChanged = feature.hasUpdate ? feature.hasUpdate(object, normalizedFeaturePatch) : false;
			const sharedChanged = this.hasSharedUpdate(object, normalizedShared);
			if (!featureChanged && !sharedChanged) return;
			await this.presentations.withBaseStyleAsync(object, () => this.overlay.mutate({
				id: this.nextMutationId("feature-update"),
				operationId: request.operationId,
				action: "programmatic",
				objectIds: [request.id],
				metadata: Object.freeze({ annotationKind: request.kind }),
				mutate: () => {
					var _a, _b;
					if (featureChanged) (_a = feature.applyUpdate) === null || _a === void 0 || _a.call(feature, object, normalizedFeaturePatch);
					if (sharedChanged) this.applySharedUpdate(object, normalizedShared);
					(_b = feature.synchronize) === null || _b === void 0 || _b.call(feature, object);
				},
				synchronize: () => this.emitStatus()
			}));
			this.synchronizePresentations();
		}
		async removeFeatures(request) {
			var _a;
			this.assertIdentifier(request.operationId, "Annotation operation id");
			const ids = (_a = validateStringList(request.ids, "Annotation removal ids")) !== null && _a !== void 0 ? _a : [];
			if (ids.length === 0) return;
			const objects = ids.map((id) => this.requireAnnotation(id, request.kind));
			await this.overlay.mutate({
				id: this.nextMutationId("remove"),
				operationId: request.operationId,
				action: "delete",
				objectIds: ids,
				metadata: Object.freeze({
					...request.kind ? { annotationKind: request.kind } : {},
					objectCount: objects.length
				}),
				mutate: () => {
					const canvas = this.host.requireCanvas("remove Annotations");
					for (const object of objects) canvas.remove(object);
				},
				synchronize: () => this.emitStatus()
			});
			this.synchronizePresentations();
		}
		getObject(id, kind) {
			const object = this.overlay.getByPersistentId(id);
			if (!object || !this.isAnnotationObject(object)) return null;
			const classification = this.overlay.classify(object);
			return !kind || (classification === null || classification === void 0 ? void 0 : classification.kind) === kind ? object : null;
		}
		listObjects(kind) {
			if (!this.features.has(kind)) return Object.freeze([]);
			return Object.freeze(this.overlay.list({
				kinds: [kind],
				includeHidden: true,
				includeLocked: true
			}));
		}
		addPreview(request) {
			this.assertActive("add an Annotation preview");
			this.assertPreviewRequest(request);
			const canvas = this.host.requireCanvas("add an Annotation preview");
			const preview = request.object;
			preview.editorAnnotationPreviewId = request.id;
			preview.editorAnnotationPreviewOwner = request.ownerKind;
			preview.editorOverlayKind = ANNOTATION_PREVIEW_KIND;
			preview.editorOverlayId = request.id;
			preview.set({
				visible: true,
				selectable: request.interactive === true,
				evented: request.interactive === true,
				hasControls: false,
				excludeFromExport: true
			});
			placeSessionObject(canvas, preview);
			if (request.select === true) canvas.setActiveObject(preview);
			const classification = this.overlay.classify(preview);
			if ((classification === null || classification === void 0 ? void 0 : classification.kind) !== ANNOTATION_PREVIEW_KIND) {
				canvas.remove(preview);
				throw new AnnotationError("Annotation preview was not indexed as transient.");
			}
			this.host.requestRender();
		}
		replacePreview(previousIds, request) {
			this.removePreview(previousIds);
			this.addPreview(request);
		}
		removePreview(ids) {
			var _a;
			const normalized = (_a = validateStringList(ids, "Annotation preview ids")) !== null && _a !== void 0 ? _a : [];
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			for (const id of normalized) {
				const object = this.overlay.getByPersistentId(id);
				if (object === null || object === void 0 ? void 0 : object.editorAnnotationPreviewOwner) {
					if (canvas.getActiveObject() === object) canvas.discardActiveObject();
					canvas.remove(object);
					object.dispose();
				}
			}
			this.host.requestRender();
		}
		hideForPreview(ids) {
			return this.overlay.hideForPreview(ids);
		}
		applyGeometry(object, mutation, preserveReadable) {
			applyAnnotationGeometry(object, mutation, this.host.fabric, preserveReadable);
		}
		resetForImage() {
			this.removeAllPreviews();
			this.presentations.reset();
			this.emitStatus();
		}
		synchronizeRuntimePresentation() {
			const canvas = this.host.getCanvas();
			if (canvas && !this.removeObjectListener) this.removeObjectListener = canvas.on("object:removed", ({ target }) => this.presentations.removeFor(target));
			this.synchronizePresentations();
		}
		dispose() {
			var _a;
			if (this.disposed) return;
			(_a = this.removeObjectListener) === null || _a === void 0 || _a.call(this);
			this.removeObjectListener = null;
			this.removeAllPreviews();
			this.presentations.reset();
			this.listeners.clear();
			for (const feature of [...this.features.values()].reverse()) this.disposeRegistrations(feature.registrations);
			this.features.clear();
			this.disposeRegistrations(this.registrations);
			this.registrations.length = 0;
			this.disposed = true;
		}
		buildOverlayKindDefinition(definition) {
			var _a;
			const stateCodec = this.buildOverlayStateCodec(definition);
			return {
				id: definition.kind,
				ownerPluginId: definition.ownerPluginId,
				classify: (object) => object.editorAnnotationKind === definition.kind && definition.classify(object),
				getPersistentId: (object) => {
					var _a;
					return (_a = object.editorOverlayId) !== null && _a !== void 0 ? _a : null;
				},
				setPersistentId: (object, id) => {
					object.editorOverlayId = id;
				},
				isHidden: (object) => object.editorOverlayHidden === true,
				setHidden: (object, hidden) => {
					const annotation = object;
					annotation.editorOverlayHidden = hidden;
					synchronizeAnnotationRuntimeState(annotation);
				},
				isLocked: (object) => object.editorOverlayLocked === true,
				setLocked: (object, locked) => {
					const annotation = object;
					annotation.editorOverlayLocked = locked;
					synchronizeAnnotationRuntimeState(annotation);
				},
				exportByDefault: (_a = definition.exportByDefault) !== null && _a !== void 0 ? _a : this.presentationOptions.exportByDefault,
				persistence: {
					mode: "persistent",
					codec: {
						type: definition.codec.type,
						version: definition.codec.version,
						serialize: (object) => {
							const annotation = object;
							return this.presentations.withBaseStyle(annotation, () => freezeEnvelope(annotation, definition.codec.serialize(object)));
						},
						validate: (value) => isEnvelopeShape(value) && (() => {
							try {
								normalizeAnnotationName(value.name);
								normalizeAnnotationMetadata(value.metadata);
								return definition.codec.validate(value.feature);
							} catch {
								return false;
							}
						})(),
						deserialize: async (value, context) => {
							var _a;
							if (!isEnvelopeShape(value) || !definition.codec.validate(value.feature)) throw new AnnotationValidationError(`Serialized ${definition.kind} data is malformed.`);
							const object = await definition.codec.deserialize(value.feature, context);
							object.editorAnnotationKind = definition.kind;
							object.editorAnnotationName = normalizeAnnotationName(value.name);
							object.editorAnnotationMetadata = normalizeAnnotationMetadata(value.metadata);
							applyAnnotationInteraction(object, value.interaction);
							(_a = definition.synchronize) === null || _a === void 0 || _a.call(definition, object);
							return object;
						}
					}
				},
				...stateCodec ? { stateCodec } : {}
			};
		}
		buildOverlayStateCodec(definition) {
			const stateCodec = definition.stateCodec;
			if (!stateCodec) return void 0;
			return {
				type: stateCodec.type,
				version: stateCodec.version,
				serialize: (object, context) => {
					const annotation = object;
					return this.presentations.withBaseStyle(annotation, () => {
						const feature = stateCodec.serialize(object, context);
						return Object.freeze({
							geometry: feature.geometry,
							metadata: normalizeAnnotationMetadata(annotation.editorAnnotationMetadata),
							data: Object.freeze({
								version: 1,
								name: normalizeAnnotationName(annotation.editorAnnotationName),
								interaction: captureAnnotationInteraction(annotation),
								feature: feature.data
							})
						});
					});
				},
				validate: (value) => {
					if (!isStateData(value.data) || !isValidAnnotationMetadata(value.metadata)) return false;
					try {
						normalizeAnnotationName(value.data.name);
						return stateCodec.validate({
							geometry: value.geometry,
							data: value.data.feature
						});
					} catch {
						return false;
					}
				},
				deserialize: async (value, context) => {
					var _a;
					if (!isStateData(value.data) || !isValidAnnotationMetadata(value.metadata)) throw new AnnotationValidationError(`Serialized ${definition.kind} State data is malformed.`);
					const object = await stateCodec.deserialize({
						geometry: value.geometry,
						data: value.data.feature
					}, context);
					object.editorAnnotationKind = definition.kind;
					object.editorAnnotationName = normalizeAnnotationName(value.data.name);
					object.editorAnnotationMetadata = normalizeAnnotationMetadata(value.metadata);
					applyAnnotationInteraction(object, value.data.interaction);
					(_a = definition.synchronize) === null || _a === void 0 || _a.call(definition, object);
					return object;
				}
			};
		}
		buildGeometryPolicy(definition) {
			return {
				id: `${definition.kind}-geometry`,
				kind: definition.kind,
				ownerPluginId: definition.ownerPluginId,
				supports: (mutation) => {
					var _a;
					return mutation.kind === "crop" || mutation.kind === "transform" && ((_a = definition.bindToImageTransform) === null || _a === void 0 ? void 0 : _a.call(definition)) === true;
				},
				apply: (object, mutation) => {
					var _a;
					if (mutation.kind !== "transform") return;
					this.applyGeometry(object, mutation, ((_a = definition.preserveReadable) === null || _a === void 0 ? void 0 : _a.call(definition)) === true);
				},
				synchronize: () => {
					var _a;
					for (const object of this.listObjects(definition.kind)) {
						synchronizeAnnotationRuntimeState(object);
						(_a = definition.synchronize) === null || _a === void 0 || _a.call(definition, object);
						this.presentations.synchronize(object);
					}
				}
			};
		}
		buildExportRenderer(definition) {
			return {
				id: `${definition.kind}-export`,
				kind: definition.kind,
				ownerPluginId: definition.ownerPluginId,
				order: 200,
				render: async (context) => {
					await this.presentations.withBaseStyleAsync(context.source, async () => {
						if (definition.render) {
							await definition.render(context);
							return;
						}
						const clone = await context.source.clone();
						clone.set({
							visible: true,
							selectable: false,
							evented: false,
							hasControls: false
						});
						context.targetCanvas.add(clone);
					});
				}
			};
		}
		buildInteractionPolicy(definition) {
			return {
				id: `${definition.kind}-interaction`,
				kind: definition.kind,
				ownerPluginId: definition.ownerPluginId,
				preview: (object) => {
					this.presentations.synchronize(object);
				},
				synchronize: (object, context) => {
					var _a;
					synchronizeAnnotationRuntimeState(object);
					(_a = definition.synchronize) === null || _a === void 0 || _a.call(definition, object);
					this.presentations.synchronize(object);
					if (this.lastInteractionId !== context.descriptor.id) {
						this.lastInteractionId = context.descriptor.id;
						this.emitStatus();
					}
				},
				validate: (object) => {
					const annotation = object;
					normalizeAnnotationName(annotation.editorAnnotationName);
					normalizeAnnotationMetadata(annotation.editorAnnotationMetadata);
				}
			};
		}
		normalizeQuery(query) {
			if (!isPlainRecord$5(query)) throw new AnnotationValidationError("Annotation query must be a plain object.");
			const allowed = /* @__PURE__ */ new Set([
				"kinds",
				"ids",
				"includeHidden",
				"includeLocked"
			]);
			if (Object.keys(query).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation query contains unknown keys.");
			const kinds = validateStringList(query.kinds, "Annotation query kinds");
			if (kinds) for (const kind of kinds) this.requireFeature(kind);
			return Object.freeze({
				kinds: kinds !== null && kinds !== void 0 ? kinds : Object.freeze([...this.features.keys()]),
				...query.ids === void 0 ? {} : { ids: validateStringList(query.ids, "Annotation query ids") },
				...query.includeHidden === void 0 ? {} : { includeHidden: validateBoolean$1(query.includeHidden, "Query includeHidden") },
				...query.includeLocked === void 0 ? {} : { includeLocked: validateBoolean$1(query.includeLocked, "Query includeLocked") }
			});
		}
		normalizeRemoveAllOptions(options) {
			var _a;
			if (!isPlainRecord$5(options)) throw new AnnotationValidationError("Annotation removeAll options must be a plain object.");
			const allowed = /* @__PURE__ */ new Set([
				"kinds",
				"ids",
				"includeHidden",
				"includeLocked",
				"force"
			]);
			if (Object.keys(options).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Annotation removeAll options contain unknown keys.");
			const typedOptions = options;
			const force = (_a = validateBoolean$1(typedOptions.force, "Annotation removeAll force")) !== null && _a !== void 0 ? _a : false;
			const query = Object.freeze({
				...typedOptions.kinds === void 0 ? {} : { kinds: typedOptions.kinds },
				...typedOptions.ids === void 0 ? {} : { ids: typedOptions.ids },
				...typedOptions.includeHidden === void 0 ? {} : { includeHidden: typedOptions.includeHidden },
				...typedOptions.includeLocked === void 0 ? {} : { includeLocked: typedOptions.includeLocked }
			});
			this.normalizeQuery(query);
			return Object.freeze({
				force,
				query
			});
		}
		describe(object, selected, layerIndex) {
			const annotation = object;
			const classification = this.overlay.classify(object);
			if (!classification || !this.features.has(classification.kind)) throw new AnnotationError("Annotation descriptor lost its Overlay classification.");
			return Object.freeze({
				id: classification.persistentId,
				kind: classification.kind,
				name: normalizeAnnotationName(annotation.editorAnnotationName),
				hidden: classification.hidden,
				locked: classification.locked,
				selected: selected.has(classification.persistentId),
				layerIndex,
				metadata: normalizeAnnotationMetadata(annotation.editorAnnotationMetadata)
			});
		}
		hasSharedUpdate(object, patch) {
			return patch.name !== void 0 && patch.name !== object.editorAnnotationName || patch.metadata !== void 0 && !equalMetadata(patch.metadata, object.editorAnnotationMetadata) || patch.hidden !== void 0 && patch.hidden !== (object.editorOverlayHidden === true) || patch.locked !== void 0 && patch.locked !== (object.editorOverlayLocked === true);
		}
		applySharedUpdate(object, patch) {
			if (patch.name !== void 0) object.editorAnnotationName = patch.name;
			if (patch.metadata !== void 0) object.editorAnnotationMetadata = normalizeAnnotationMetadata(patch.metadata);
			if (patch.hidden !== void 0) object.editorOverlayHidden = patch.hidden;
			if (patch.locked !== void 0) object.editorOverlayLocked = patch.locked;
			synchronizeAnnotationRuntimeState(object);
		}
		async moveLayer(id, direction) {
			const object = this.requireAnnotation(id);
			const overlays = this.persistentOverlayObjects();
			const index = overlays.indexOf(object);
			if (index < 0 || (direction === "forward" || direction === "front") && index === overlays.length - 1 || (direction === "backward" || direction === "back") && index === 0) return;
			if (direction === "forward") await this.overlay.bringForward(id);
			else if (direction === "backward") await this.overlay.sendBackward(id);
			else if (direction === "front") await this.overlay.bringToFront(id);
			else await this.overlay.sendToBack(id);
			this.emitStatus();
		}
		persistentOverlayObjects() {
			return Object.freeze(this.overlay.list({
				includeHidden: true,
				includeLocked: true
			}).filter((object) => {
				var _a;
				return ((_a = this.overlay.classify(object)) === null || _a === void 0 ? void 0 : _a.kind) !== ANNOTATION_PREVIEW_KIND;
			}));
		}
		isAnnotationObject(object) {
			const classification = this.overlay.classify(object);
			return !!classification && this.features.has(classification.kind);
		}
		describePresentationOwner(object) {
			var _a, _b;
			const id = object.editorOverlayId;
			if (!id) return null;
			return (_b = (_a = this.presentationDescriptors) === null || _a === void 0 ? void 0 : _a.get(object)) !== null && _b !== void 0 ? _b : this.get(id);
		}
		synchronizePresentations() {
			if (this.disposed) return;
			const objects = this.overlay.list({
				kinds: [...this.features.keys()],
				includeHidden: true,
				includeLocked: true
			}).filter((object) => this.isAnnotationObject(object));
			if (objects.length === 0) {
				this.presentations.synchronizeAll(objects);
				return;
			}
			const layers = new Map(this.persistentOverlayObjects().map((object, index) => [object, index]));
			const selected = new Set(this.overlay.getSelection().ids);
			this.presentationDescriptors = new Map(objects.map((object) => {
				var _a;
				return [object, this.describe(object, selected, (_a = layers.get(object)) !== null && _a !== void 0 ? _a : -1)];
			}));
			try {
				this.presentations.synchronizeAll(objects);
			} finally {
				this.presentationDescriptors = null;
			}
		}
		requireAnnotation(id, kind) {
			this.assertIdentifier(id, "Annotation id");
			const object = this.getObject(id, kind);
			if (!object) throw new AnnotationNotFoundError(kind ? `Annotation "${id}" of kind "${kind}" was not found.` : `Annotation "${id}" was not found.`);
			return object;
		}
		requireFeature(kind) {
			if (!FEATURE_KIND_PATTERN.test(kind) || kind === ANNOTATION_PREVIEW_KIND) throw new AnnotationValidationError(`Annotation Feature kind "${kind}" is invalid.`);
			const feature = this.features.get(kind);
			if (!feature) throw new AnnotationNotFoundError(`Annotation Feature "${kind}" is not installed.`);
			return feature;
		}
		validateFeatureDefinition(definition) {
			if (!isPlainRecord$5(definition)) throw new AnnotationValidationError("Annotation Feature definition must be an object.");
			if (!FEATURE_KIND_PATTERN.test(definition.kind) || definition.kind === ANNOTATION_PREVIEW_KIND) throw new AnnotationValidationError("Annotation Feature kind is invalid.");
			this.assertIdentifier(definition.ownerPluginId, "Annotation Feature owner");
			if (typeof definition.classify !== "function" || !isPlainRecord$5(definition.codec) || !IDENTIFIER_PATTERN.test(definition.codec.type) || !/^\d+\.\d+\.\d+$/.test(definition.codec.version) || typeof definition.codec.serialize !== "function" || typeof definition.codec.validate !== "function" || typeof definition.codec.deserialize !== "function") throw new AnnotationValidationError("Annotation Feature codec is invalid.");
		}
		assertPreviewRequest(request) {
			this.assertIdentifier(request.id, "Annotation preview id");
			this.requireFeature(request.ownerKind);
			if (!request.object || typeof request.object !== "object") throw new AnnotationValidationError("Annotation preview object is invalid.");
		}
		removeAllPreviews() {
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			for (const object of [...canvas.getObjects()]) {
				if (object.editorOverlayKind !== ANNOTATION_PREVIEW_KIND) continue;
				canvas.remove(object);
				object.dispose();
			}
			this.host.requestRender();
		}
		emitStatus() {
			if (this.disposed || this.listeners.size === 0) return;
			const status = Object.freeze({
				annotations: this.list({
					includeHidden: true,
					includeLocked: true
				}),
				selectionIds: Object.freeze(this.overlay.getSelection().ids.filter((id) => this.get(id) !== null))
			});
			for (const listener of [...this.listeners]) try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "An Annotation status listener failed.");
			}
		}
		createAnnotationId() {
			var _a, _b;
			const randomId = (_b = (_a = globalThis.crypto) === null || _a === void 0 ? void 0 : _a.randomUUID) === null || _b === void 0 ? void 0 : _b.call(_a);
			return randomId ? `annotation:${randomId}` : `annotation:${Date.now().toString(36)}:${++this.generatedIdSequence}`;
		}
		nextMutationId(action) {
			return `annotation:${action}:${++this.mutationSequence}`;
		}
		disposeRegistrations(registrations) {
			const errors = [];
			for (let index = registrations.length - 1; index >= 0; index -= 1) try {
				const result = registrations[index].dispose();
				if (result instanceof Promise) result.catch((error) => this.host.reportWarning(error, "Annotation cleanup failed."));
			} catch (error) {
				errors.push(error);
			}
			if (errors.length > 0) throw new AnnotationError(`Annotation cleanup had ${errors.length} synchronous error(s).`);
		}
		assertIdentifier(value, label) {
			if (typeof value !== "string" || !IDENTIFIER_PATTERN.test(value)) throw new AnnotationValidationError(`${label} is invalid.`);
		}
		assertActive(operation) {
			if (this.disposed) throw new AnnotationError(`Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/foundations/annotation/index.js
	const ANNOTATION_CAPABILITY = createCapabilityToken("foundation:annotation", "1.0.0");
	const ANNOTATION_AUTHORING_CAPABILITY = createCapabilityToken("foundation:annotation-authoring", "1.0.0");
	const annotationFoundationRef = definePluginRef("foundation:annotation", "1.0.0");
	function annotationFoundationPlugin(options = {}) {
		let controller = null;
		return definePlugin({
			ref: annotationFoundationRef,
			manifest: {
				id: annotationFoundationRef.id,
				version: "1.0.0",
				apiVersion: annotationFoundationRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins: [overlayFoundationRef],
				requires: [
					{
						token: OVERLAY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: OVERLAY_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"fabric:custom-class"
				]
			},
			setupMode: "sync",
			setup(context) {
				const overlay = context.capabilities.require(OVERLAY_CAPABILITY);
				const registration = context.capabilities.require(OVERLAY_REGISTRATION_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabric = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const state = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				for (const operationId of [
					"annotation:update",
					"annotation:remove",
					"annotation:remove-all"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				}));
				context.disposables.add(context.events.on("state:loaded", () => controller === null || controller === void 0 ? void 0 : controller.synchronizeRuntimePresentation()));
				controller = new AnnotationController(Object.freeze({
					...diagnostics,
					...fabric,
					...canvas,
					...render
				}), Object.freeze({
					...overlay,
					...registration
				}), options, state);
				context.capabilities.provide(ANNOTATION_CAPABILITY, controller, { version: ANNOTATION_CAPABILITY.version });
				context.capabilities.provide(ANNOTATION_AUTHORING_CAPABILITY, controller, {
					version: ANNOTATION_AUTHORING_CAPABILITY.version,
					requiredPermission: "fabric:objects"
				});
				return controller;
			},
			onImageLoaded() {
				controller === null || controller === void 0 || controller.synchronizeRuntimePresentation();
			},
			onImageCleared() {
				controller === null || controller === void 0 || controller.resetForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/fabric/fabric-animation.js
	const ANIMATION_SETTLE_GRACE_MS = 1e3;
	const ANIMATION_ABORT_QUIESCENCE_MS = 50;
	function animateProps(object, props, options, control) {
		return new Promise((resolve, reject) => {
			const propCount = Object.keys(props).length;
			if (propCount === 0 || control.isDisposed()) {
				resolve();
				return;
			}
			let completed = 0;
			let settled = false;
			let aborters = [];
			let timeoutId = null;
			let abortDeadlineId = null;
			let quiescenceTimeoutId = null;
			let unregisterAborter = null;
			let aborting = false;
			let abortedHandleCount = 0;
			const cleanup = () => {
				if (timeoutId !== null) {
					clearTimeout(timeoutId);
					timeoutId = null;
				}
				if (abortDeadlineId !== null) {
					clearTimeout(abortDeadlineId);
					abortDeadlineId = null;
				}
				if (quiescenceTimeoutId !== null) {
					clearTimeout(quiescenceTimeoutId);
					quiescenceTimeoutId = null;
				}
				unregisterAborter === null || unregisterAborter === void 0 || unregisterAborter();
				unregisterAborter = null;
			};
			const settle = () => {
				if (settled) return;
				settled = true;
				cleanup();
				resolve();
			};
			const fail = (error) => {
				if (settled) return;
				settled = true;
				cleanup();
				reject(error);
			};
			const abortAnimationHandles = () => {
				for (let index = abortedHandleCount; index < aborters.length; index += 1, abortedHandleCount += 1) {
					const abort = aborters[index];
					if (!abort) continue;
					try {
						abort();
					} catch {}
				}
			};
			const scheduleQuiescenceSettlement = () => {
				if (quiescenceTimeoutId !== null) clearTimeout(quiescenceTimeoutId);
				quiescenceTimeoutId = setTimeout(settle, ANIMATION_ABORT_QUIESCENCE_MS);
			};
			const abortAndQuiesce = () => {
				if (settled) return;
				if (!aborting) {
					aborting = true;
					if (timeoutId !== null) {
						clearTimeout(timeoutId);
						timeoutId = null;
					}
					abortDeadlineId = setTimeout(settle, ANIMATION_SETTLE_GRACE_MS);
				}
				abortAnimationHandles();
				scheduleQuiescenceSettlement();
			};
			const duration = Number.isFinite(options.duration) ? Math.max(0, options.duration) : 0;
			timeoutId = setTimeout(abortAndQuiesce, duration + ANIMATION_SETTLE_GRACE_MS);
			unregisterAborter = control.registerAnimationAborter(abortAndQuiesce);
			try {
				aborters = collectAnimationAborters(object.animate(props, {
					duration,
					onChange: () => {
						var _a;
						if (aborting) {
							scheduleQuiescenceSettlement();
							return;
						}
						if (control.isDisposed()) return;
						(_a = options.onChange) === null || _a === void 0 || _a.call(options);
					},
					onComplete: () => {
						if (aborting) {
							scheduleQuiescenceSettlement();
							return;
						}
						if (++completed >= propCount) settle();
					}
				}));
				if (aborting) abortAnimationHandles();
			} catch (error) {
				fail(error);
			}
		});
	}
	function collectAnimationAborters(animationResult) {
		return (Array.isArray(animationResult) ? animationResult : animationResult && typeof animationResult === "object" ? Object.values(animationResult) : [animationResult]).flatMap((handle) => {
			const abort = handle === null || handle === void 0 ? void 0 : handle.abort;
			return typeof abort === "function" ? [() => abort.call(handle)] : [];
		});
	}
	function restoreOrigin(object, originX, originY) {
		try {
			const center = object.getCenterPoint();
			object.set({
				originX,
				originY
			});
			object.setPositionByOrigin(center, "center", "center");
			object.setCoords();
		} catch {}
	}

// dist/esm/plugins/transform/transform-controller.js
	const DEFAULT_OPTIONS = Object.freeze({
		animationDuration: 300,
		minScale: .1,
		maxScale: 5,
		scaleStep: .05,
		rotationStep: 90
	});
	function nonNegative$1(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
	}
	function positive$1(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
	}
	function resolveTransformOptions(options = {}) {
		const minScale = positive$1(options.minScale, DEFAULT_OPTIONS.minScale);
		const maxScale = Math.max(minScale, positive$1(options.maxScale, DEFAULT_OPTIONS.maxScale));
		return Object.freeze({
			animationDuration: nonNegative$1(options.animationDuration, DEFAULT_OPTIONS.animationDuration),
			minScale,
			maxScale,
			scaleStep: positive$1(options.scaleStep, DEFAULT_OPTIONS.scaleStep),
			rotationStep: positive$1(options.rotationStep, DEFAULT_OPTIONS.rotationStep)
		});
	}
	function cloneState(state) {
		return Object.freeze({ ...state });
	}
	var MutationAnimationScope = class {
		constructor(owner, unregisterScope) {
			Object.defineProperty(this, "owner", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: owner
			});
			Object.defineProperty(this, "unregisterScope", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: unregisterScope
			});
			Object.defineProperty(this, "cancelled", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "aborters", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "idleWaiters", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
		}
		isDisposed() {
			return this.cancelled || this.owner.isDisposed();
		}
		registerAnimationAborter(abort) {
			if (this.isDisposed()) {
				abort();
				return () => void 0;
			}
			this.aborters.add(abort);
			return () => {
				this.aborters.delete(abort);
				this.resolveIdleWaiters();
			};
		}
		cancelAnimations() {
			if (this.cancelled) return this.waitForIdle();
			this.cancelled = true;
			for (const abort of [...this.aborters]) try {
				abort();
			} catch {
				this.aborters.delete(abort);
			}
			return this.waitForIdle();
		}
		dispose() {
			if (!this.cancelled) {
				this.cancelled = true;
				for (const abort of [...this.aborters]) try {
					abort();
				} catch {}
			}
			this.aborters.clear();
			this.resolveIdleWaiters();
			this.unregisterScope();
		}
		waitForIdle() {
			if (this.aborters.size === 0) return Promise.resolve();
			return new Promise((resolve) => this.idleWaiters.add(resolve));
		}
		resolveIdleWaiters() {
			if (this.aborters.size > 0) return;
			for (const resolve of this.idleWaiters) resolve();
			this.idleWaiters.clear();
		}
	};
	var PluginAnimationControl = class {
		constructor() {
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "scopes", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
		}
		isDisposed() {
			return this.disposed;
		}
		createScope() {
			const scope = new MutationAnimationScope(this, () => this.scopes.delete(scope));
			if (this.disposed) scope.dispose();
			else this.scopes.add(scope);
			return scope;
		}
		dispose() {
			if (this.disposed) return;
			this.disposed = true;
			for (const scope of [...this.scopes]) scope.dispose();
			this.scopes.clear();
		}
	};
	var TransformPluginController = class {
		constructor(environment, baseImage, render, geometry, options) {
			Object.defineProperty(this, "environment", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: environment
			});
			Object.defineProperty(this, "baseImage", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: baseImage
			});
			Object.defineProperty(this, "render", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: render
			});
			Object.defineProperty(this, "geometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: geometry
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "animations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: new PluginAnimationControl()
			});
			Object.defineProperty(this, "state", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: {
					scale: 1,
					rotationDegrees: 0,
					flipX: false,
					flipY: false
				}
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
		}
		scale(factor, options = {}) {
			return this.scaleWithOperation(factor, "transform:scale", options);
		}
		scaleWithOperation(factor, operationId, options = {}) {
			if (typeof factor === "number" && !Number.isFinite(factor)) return Promise.reject(/* @__PURE__ */ new TypeError("Scale must be finite."));
			return this.enqueue(operationId, async (signal, animations) => {
				const image = this.baseImage.getBaseImage();
				if (!image) return;
				await this.applyScale(image, typeof factor === "function" ? factor() : factor, signal, animations);
			}, options);
		}
		zoomIn(options = {}) {
			return this.scaleWithOperation(() => Number((this.state.scale + this.options.scaleStep).toPrecision(15)), "transform:zoom-in", options);
		}
		zoomOut(options = {}) {
			return this.scaleWithOperation(() => Number((this.state.scale - this.options.scaleStep).toPrecision(15)), "transform:zoom-out", options);
		}
		rotate(degrees, options = {}) {
			if (!Number.isFinite(degrees)) return Promise.reject(/* @__PURE__ */ new TypeError("Rotation must be finite."));
			return this.enqueue("transform:rotate", async (signal, animations) => {
				const image = this.baseImage.getBaseImage();
				if (!image) return;
				await this.applyRotation(image, degrees, signal, animations);
			}, options);
		}
		flipHorizontal(options = {}) {
			return this.flip("flipX", "transform:flip-horizontal", options);
		}
		flipVertical(options = {}) {
			return this.flip("flipY", "transform:flip-vertical", options);
		}
		resetImageTransform(options = {}) {
			return this.enqueue("transform:reset", async (signal, animations) => {
				const image = this.baseImage.getBaseImage();
				if (!image) return;
				await this.applyScale(image, 1, signal, animations);
				await this.applyRotation(image, 0, signal, animations);
				image.set({
					flipX: false,
					flipY: false
				});
				image.setCoords();
				this.state.flipX = false;
				this.state.flipY = false;
			}, options);
		}
		getState() {
			return cloneState(this.state);
		}
		restoreState(state) {
			this.state.scale = state.scale;
			this.state.rotationDegrees = state.rotationDegrees;
			this.state.flipX = state.flipX;
			this.state.flipY = state.flipY;
		}
		resetStateFromImage() {
			const image = this.baseImage.getBaseImage();
			this.state.scale = 1;
			this.state.rotationDegrees = Number(image === null || image === void 0 ? void 0 : image.angle) || 0;
			this.state.flipX = (image === null || image === void 0 ? void 0 : image.flipX) === true;
			this.state.flipY = (image === null || image === void 0 ? void 0 : image.flipY) === true;
		}
		dispose() {
			this.animations.dispose();
		}
		flip(property, operationId, options) {
			return this.enqueue(operationId, async () => {
				const image = this.baseImage.getBaseImage();
				if (!image) return;
				const center = image.getCenterPoint();
				image.set({
					originX: "center",
					originY: "center"
				});
				image.setPositionByOrigin(center, "center", "center");
				image.set({ [property]: !image[property] });
				image.setCoords();
				const topLeft = this.computeTopLeftPoint(image);
				image.set({
					originX: "left",
					originY: "top"
				});
				image.setPositionByOrigin(topLeft, "left", "top");
				image.setCoords();
				this.state[property] = image[property] === true;
			}, options);
		}
		enqueue(operationId, mutate, options) {
			if (this.animations.isDisposed()) return Promise.resolve();
			if (!this.baseImage.getBaseImage()) return Promise.resolve();
			let rollback = null;
			let mutatedImage = null;
			const mutationId = `${operationId}:${++this.mutationSequence}`;
			const animations = this.animations.createScope();
			let operation;
			try {
				operation = this.geometry.run({
					id: mutationId,
					kind: "transform",
					operationId,
					...options.parent ? { parent: options.parent } : {},
					mutateBase: async ({ signal }) => {
						mutatedImage = this.baseImage.getBaseImage();
						if (mutatedImage) rollback = this.captureRollback(mutatedImage);
						await mutate(signal, animations);
					},
					rollbackBase: async () => {
						await animations.cancelAnimations();
						if (mutatedImage && rollback) this.restoreRollback(mutatedImage, rollback);
					},
					metadata: Object.freeze({ pluginId: "plugin:transform" })
				});
			} catch (error) {
				animations.dispose();
				return Promise.reject(error);
			}
			return operation.then(() => void 0).finally(() => animations.dispose());
		}
		async applyScale(image, factor, signal, animations) {
			this.throwIfAborted(signal);
			const scale = Math.max(this.options.minScale, Math.min(this.options.maxScale, factor));
			const topLeft = this.computeTopLeftPoint(image);
			image.set({
				originX: "left",
				originY: "top"
			});
			image.setPositionByOrigin(topLeft, "left", "top");
			image.setCoords();
			const target = this.baseImage.getBaseImageScale() * scale;
			await this.runAnimation(signal, () => animateProps(image, {
				scaleX: target,
				scaleY: target
			}, {
				duration: this.options.animationDuration,
				onChange: () => this.render.requestRender()
			}, animations), animations);
			this.throwIfAborted(signal);
			image.set({
				scaleX: target,
				scaleY: target
			});
			image.setCoords();
			this.state.scale = scale;
		}
		async applyRotation(image, degrees, signal, animations) {
			this.throwIfAborted(signal);
			const center = image.getCenterPoint();
			image.set({
				originX: "center",
				originY: "center"
			});
			image.setPositionByOrigin(center, "center", "center");
			image.setCoords();
			try {
				await this.runAnimation(signal, () => animateProps(image, { angle: degrees }, {
					duration: this.options.animationDuration,
					onChange: () => this.render.requestRender()
				}, animations), animations);
				this.throwIfAborted(signal);
				image.set("angle", degrees);
				image.setCoords();
				const topLeft = this.computeTopLeftPoint(image);
				image.set({
					originX: "left",
					originY: "top"
				});
				image.setPositionByOrigin(topLeft, "left", "top");
				image.setCoords();
				this.state.rotationDegrees = degrees;
			} finally {
				restoreOrigin(image, "left", "top");
			}
		}
		captureRollback(image) {
			return Object.freeze({
				transform: this.getState(),
				image: Object.freeze({
					left: Number(image.left) || 0,
					top: Number(image.top) || 0,
					scaleX: Number(image.scaleX) || 1,
					scaleY: Number(image.scaleY) || 1,
					angle: Number(image.angle) || 0,
					flipX: image.flipX === true,
					flipY: image.flipY === true,
					originX: image.originX,
					originY: image.originY
				})
			});
		}
		restoreRollback(image, rollback) {
			if (this.environment.isDisposed()) return;
			image.set(rollback.image);
			image.setCoords();
			this.restoreState(rollback.transform);
			this.render.requestRender();
		}
		computeTopLeftPoint(image) {
			image.setCoords();
			const first = image.getCoords()[0];
			if (first) return first;
			const bounds = image.getBoundingRect();
			const PointConstructor = this.environment.fabric.Point;
			if (typeof PointConstructor === "function") return new PointConstructor(bounds.left, bounds.top);
			return {
				x: bounds.left,
				y: bounds.top
			};
		}
		throwIfAborted(signal) {
			var _a;
			if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Error("Transform operation aborted.");
			if (this.animations.isDisposed()) throw new Error("Transform plugin is disposed.");
		}
		async runAnimation(signal, animation, animations) {
			const cancel = () => {
				animations.cancelAnimations().catch(() => void 0);
			};
			signal.addEventListener("abort", cancel, { once: true });
			if (signal.aborted) cancel();
			try {
				await animation();
			} finally {
				signal.removeEventListener("abort", cancel);
			}
		}
	};

// dist/esm/plugins/transform/index.js
	const transformPluginRef = definePluginRef("plugin:transform", "1.0.0");
	function isTransformState(value) {
		if (typeof value !== "object" || value === null) return false;
		const candidate = value;
		return typeof candidate.scale === "number" && Number.isFinite(candidate.scale) && candidate.scale > 0 && typeof candidate.rotationDegrees === "number" && Number.isFinite(candidate.rotationDegrees) && typeof candidate.flipX === "boolean" && typeof candidate.flipY === "boolean";
	}
	function transformPlugin(options = {}) {
		const resolved = resolveTransformOptions(options);
		let controller = null;
		return definePlugin({
			ref: transformPluginRef,
			manifest: {
				id: transformPluginRef.id,
				version: "1.0.0",
				apiVersion: transformPluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: CORE_STATUS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: GEOMETRY_MUTATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:objects", "core:geometry-participant"]
			},
			setupMode: "sync",
			setup(context) {
				const status = context.capabilities.require(CORE_STATUS_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const state = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const geometry = context.capabilities.require(GEOMETRY_MUTATION_CAPABILITY);
				controller = new TransformPluginController(Object.freeze({
					...status,
					...fabricRuntime
				}), baseImage, render, geometry, resolved);
				for (const id of [
					"transform:scale",
					"transform:zoom-in",
					"transform:zoom-out",
					"transform:rotate",
					"transform:flip-horizontal",
					"transform:flip-vertical",
					"transform:reset"
				]) context.operations.register({
					id,
					mode: id.includes("flip") || id === "transform:reset" ? "mutation" : "animation",
					conflictDomains: GEOMETRY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				context.disposables.add(state.registerSlice({
					id: transformPluginRef.id,
					version: 1,
					capturePolicy: "always",
					capture: () => {
						var _a;
						return (_a = controller === null || controller === void 0 ? void 0 : controller.getState()) !== null && _a !== void 0 ? _a : {
							scale: 1,
							rotationDegrees: 0,
							flipX: false,
							flipY: false
						};
					},
					validate: (value) => isTransformState(value) ? {
						valid: true,
						value
					} : {
						valid: false,
						message: "Transform state is malformed."
					},
					restore: (value) => controller === null || controller === void 0 ? void 0 : controller.restoreState(value),
					clearState: () => controller === null || controller === void 0 ? void 0 : controller.resetStateFromImage()
				}));
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(transformPluginRef.id);
					return controller;
				};
				return Object.freeze({
					scale: (factor, mutationOptions) => requireController().scale(factor, mutationOptions),
					zoomIn: (mutationOptions) => requireController().zoomIn(mutationOptions),
					zoomOut: (mutationOptions) => requireController().zoomOut(mutationOptions),
					rotate: (degrees, mutationOptions) => requireController().rotate(degrees, mutationOptions),
					flipHorizontal: (mutationOptions) => requireController().flipHorizontal(mutationOptions),
					flipVertical: (mutationOptions) => requireController().flipVertical(mutationOptions),
					resetImageTransform: (mutationOptions) => requireController().resetImageTransform(mutationOptions),
					getState: () => requireController().getState()
				});
			},
			onImageLoaded() {
				controller === null || controller === void 0 || controller.resetStateFromImage();
			},
			onImageCleared() {
				controller === null || controller === void 0 || controller.resetStateFromImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/history/retained-size-estimator.js
	const BOOLEAN_BYTES = 4;
	const DATE_BYTES = 8;
	const NUMBER_BYTES = 8;
	const OBJECT_OVERHEAD_BYTES = 16;
	const COLLECTION_ENTRY_OVERHEAD_BYTES = 8;
	const PROPERTY_OVERHEAD_BYTES = 8;
	function addBytes(total, additional) {
		return total > Number.MAX_SAFE_INTEGER - additional ? Number.MAX_SAFE_INTEGER : total + additional;
	}
	function utf8ByteLength(value) {
		if (/^\p{ASCII}*$/u.test(value)) return value.length;
		let bytes = 0;
		for (let index = 0; index < value.length; index += 1) {
			const codeUnit = value.charCodeAt(index);
			if (codeUnit <= 127) bytes += 1;
			else if (codeUnit <= 2047) bytes += 2;
			else if (codeUnit >= 55296 && codeUnit <= 56319 && index + 1 < value.length && value.charCodeAt(index + 1) >= 56320 && value.charCodeAt(index + 1) <= 57343) {
				bytes += 4;
				index += 1;
			} else bytes += 3;
		}
		return bytes;
	}
	function estimatePropertyKeyBytes(key) {
		var _a;
		return utf8ByteLength(typeof key === "symbol" ? (_a = key.description) !== null && _a !== void 0 ? _a : "" : String(key));
	}
	function estimateObjectBytes(value, seen, sharedStrings) {
		if (seen.has(value)) return 0;
		seen.add(value);
		if (value instanceof ArrayBuffer) return value.byteLength;
		if (ArrayBuffer.isView(value)) return value.byteLength;
		if (value instanceof Date) return DATE_BYTES;
		let bytes = OBJECT_OVERHEAD_BYTES;
		if (value instanceof Map) {
			for (const [key, entryValue] of value) {
				bytes = addBytes(bytes, COLLECTION_ENTRY_OVERHEAD_BYTES);
				bytes = addBytes(bytes, estimateValueBytes(key, seen, sharedStrings));
				bytes = addBytes(bytes, estimateValueBytes(entryValue, seen, sharedStrings));
			}
			return bytes;
		}
		if (value instanceof Set) {
			for (const entryValue of value) {
				bytes = addBytes(bytes, COLLECTION_ENTRY_OVERHEAD_BYTES);
				bytes = addBytes(bytes, estimateValueBytes(entryValue, seen, sharedStrings));
			}
			return bytes;
		}
		for (const key of Reflect.ownKeys(value)) {
			const descriptor = Object.getOwnPropertyDescriptor(value, key);
			if (!descriptor || !("value" in descriptor)) continue;
			bytes = addBytes(bytes, PROPERTY_OVERHEAD_BYTES);
			bytes = addBytes(bytes, estimatePropertyKeyBytes(key));
			bytes = addBytes(bytes, estimateValueBytes(descriptor.value, seen, sharedStrings));
		}
		return bytes;
	}
	function estimateValueBytes(value, seen, sharedStrings) {
		var _a;
		switch (typeof value) {
			case "undefined": return 0;
			case "boolean": return BOOLEAN_BYTES;
			case "number": return NUMBER_BYTES;
			case "bigint": return utf8ByteLength(value.toString());
			case "string":
				if (value.length >= 4096) {
					if (sharedStrings.has(value)) return 0;
					sharedStrings.add(value);
				}
				return utf8ByteLength(value);
			case "symbol": return utf8ByteLength((_a = value.description) !== null && _a !== void 0 ? _a : "");
			case "function": return estimateObjectBytes(value, seen, sharedStrings);
			case "object": return value === null ? 0 : estimateObjectBytes(value, seen, sharedStrings);
		}
	}
	function estimateRetainedBytes(value, sharedStrings = /* @__PURE__ */ new Set()) {
		return estimateValueBytes(value, /* @__PURE__ */ new WeakSet(), sharedStrings);
	}

// dist/esm/plugins/history/history-controller.js
	const DEFAULT_MAX_HISTORY_BYTES = 0x8000000;
	function resolveMaxSize(value) {
		return typeof value === "number" && Number.isSafeInteger(value) && value > 0 ? value : 50;
	}
	function resolveMaxBytes(value) {
		if (value === void 0) return DEFAULT_MAX_HISTORY_BYTES;
		if (!Number.isSafeInteger(value) || value <= 0) throw new CoreRuntimeError("[ImageEditor] History maxBytes must be a positive safe integer.", { code: "HISTORY_MAX_BYTES_INVALID" });
		return value;
	}
	var HistoryPluginController = class {
		constructor(state, operations, options = {}, reportWarning) {
			Object.defineProperty(this, "state", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: state
			});
			Object.defineProperty(this, "operations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: operations
			});
			Object.defineProperty(this, "reportWarning", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: reportWarning
			});
			Object.defineProperty(this, "records", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "position", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "retainedBytes", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.enabled = options.enabled !== false;
			this.maxSize = resolveMaxSize(options.maxSize);
			this.maxBytes = resolveMaxBytes(options.maxBytes);
			if (options.onChange) this.listeners.add(options.onChange);
		}
		get isEnabled() {
			return !this.disposed && this.enabled;
		}
		get length() {
			return this.records.length;
		}
		isAvailable() {
			return !this.disposed;
		}
		commit(record) {
			if (!this.isEnabled) return;
			if (record.operationId === coreOperationIds.loadImage || record.operationId === coreOperationIds.commitLoadImage || record.operationId === coreOperationIds.loadState) {
				if (this.resetTimeline()) this.emitChange();
				return;
			}
			this.push(record);
		}
		push(record) {
			this.assertActive("push History");
			if (!this.enabled) return;
			if (!record || typeof record.operationId !== "string" || record.operationId.length === 0) throw new CoreRuntimeError("[ImageEditor] History record operationId is invalid.");
			const retainedRecord = Object.freeze({
				operationId: record.operationId,
				before: record.before,
				after: record.after,
				timestamp: record.timestamp,
				detail: record.detail
			});
			const bytes = estimateRetainedBytes(retainedRecord);
			if (bytes > this.maxBytes) {
				const changed = this.resetTimeline();
				const warning = new CoreRuntimeError(`[ImageEditor] History record "${record.operationId}" exceeds maxBytes and was not retained.`, { code: "HISTORY_RECORD_BYTE_LIMIT_EXCEEDED" });
				this.reportWarning(warning, `History record "${record.operationId}" requires ${bytes} bytes, exceeding the ${this.maxBytes}-byte limit.`);
				if (changed) this.emitChange();
				return;
			}
			this.removeEntries(this.position, this.records.length - this.position);
			this.records.push(Object.freeze({ record: retainedRecord }));
			this.updateRetainedBytes();
			this.evictOverflow();
			this.position = this.records.length;
			this.emitChange();
		}
		enable(options) {
			this.assertActive("enable History");
			if ((options === null || options === void 0 ? void 0 : options.baseline) !== "current") throw new CoreRuntimeError("[ImageEditor] History can enable only from the current baseline.", { code: "HISTORY_BASELINE_UNSUPPORTED" });
			return this.operations.run("history:enable", async () => {
				if (this.enabled) return;
				this.state.captureMemento();
				this.records = [];
				this.position = 0;
				this.retainedBytes = 0;
				this.enabled = true;
				this.emitChange();
			});
		}
		disable(options = {}) {
			var _a;
			this.assertActive("disable History");
			if (options.clear !== void 0 && typeof options.clear !== "boolean") throw new CoreRuntimeError("[ImageEditor] History disable clear must be a boolean.", { code: "HISTORY_DISABLE_OPTION_INVALID" });
			const shouldClear = (_a = options.clear) !== null && _a !== void 0 ? _a : true;
			return this.operations.run("history:disable", async () => {
				const wasEnabled = this.enabled;
				const hadRecords = this.records.length > 0 || this.position !== 0;
				this.enabled = false;
				if (shouldClear) this.resetTimeline();
				if (wasEnabled || shouldClear && hadRecords) this.emitChange();
			});
		}
		undo() {
			this.assertActive("undo");
			if (!this.canUndo()) return Promise.resolve();
			return this.operations.run(historyOperationIds.undo, async () => {
				const entry = this.records[this.position - 1];
				if (!entry) return;
				await this.restoreTransactionally(entry.record.before, "undo");
				this.position -= 1;
				this.emitChange();
			});
		}
		redo() {
			this.assertActive("redo");
			if (!this.canRedo()) return Promise.resolve();
			return this.operations.run(historyOperationIds.redo, async () => {
				const entry = this.records[this.position];
				if (!entry) return;
				await this.restoreTransactionally(entry.record.after, "redo");
				this.position += 1;
				this.emitChange();
			});
		}
		canUndo() {
			return this.isEnabled && this.position > 0;
		}
		canRedo() {
			return this.isEnabled && this.position < this.records.length;
		}
		clear() {
			if (this.disposed) return;
			if (this.resetTimeline()) this.emitChange();
		}
		onChange(handler) {
			this.assertActive("subscribe to History");
			this.listeners.add(handler);
			return () => {
				this.listeners.delete(handler);
			};
		}
		getState() {
			return Object.freeze({
				isEnabled: this.isEnabled,
				canUndo: this.canUndo(),
				canRedo: this.canRedo(),
				length: this.records.length,
				size: this.records.length,
				position: this.position,
				bytes: this.retainedBytes,
				maxBytes: this.maxBytes
			});
		}
		dispose() {
			if (this.disposed) return;
			this.records = [];
			this.position = 0;
			this.retainedBytes = 0;
			this.enabled = false;
			this.listeners.clear();
			this.disposed = true;
		}
		resetTimeline() {
			const changed = this.records.length > 0 || this.position !== 0 || this.retainedBytes !== 0;
			this.records = [];
			this.position = 0;
			this.retainedBytes = 0;
			return changed;
		}
		removeEntries(start, deleteCount) {
			if (deleteCount <= 0) return;
			this.records.splice(start, deleteCount);
			this.updateRetainedBytes();
		}
		updateRetainedBytes() {
			const sharedStrings = /* @__PURE__ */ new Set();
			this.retainedBytes = this.records.reduce((total, entry) => total + estimateRetainedBytes(entry.record, sharedStrings), 0);
		}
		evictOverflow() {
			while (this.records.length > this.maxSize || this.retainedBytes > this.maxBytes) this.removeEntries(0, 1);
		}
		async restoreTransactionally(target, operation) {
			const rollback = this.state.captureMemento();
			try {
				await this.state.restoreMemento(target, { rollbackOnFailure: false });
			} catch (error) {
				try {
					await this.state.restoreMemento(rollback, { rollbackOnFailure: false });
				} catch (rollbackError) {
					const failure = new CoreRuntimeError(`[ImageEditor] History ${operation} failed and rollback could not restore state.`, {
						code: "HISTORY_UNRECOVERABLE_ERROR",
						cause: Object.freeze([error, rollbackError]),
						behavior: "fatal-rollback"
					});
					this.state.reportFatal(failure);
					throw failure;
				}
				throw new CoreRuntimeError(`[ImageEditor] History ${operation} failed.`, {
					code: "HISTORY_RESTORE_ERROR",
					cause: error
				});
			}
		}
		emitChange() {
			const availability = this.getState();
			for (const listener of [...this.listeners]) try {
				listener(availability);
			} catch (error) {
				this.reportWarning(error, "History onChange callback failed.");
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} after History disposal.`);
		}
	};

// dist/esm/plugins/history/index.js
	const HISTORY_CAPABILITY = createCapabilityToken("plugin:history", "1.0.0");
	const historyPluginRef = definePluginRef("plugin:history", "1.0.0");
	function historyPlugin(options = {}) {
		let controller = null;
		return definePlugin({
			ref: historyPluginRef,
			manifest: {
				id: historyPluginRef.id,
				version: "1.0.0",
				apiVersion: historyPluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [{
					token: CORE_DIAGNOSTICS_CAPABILITY,
					range: "^1.0.0"
				}, {
					token: MEMENTO_HISTORY_CAPABILITY,
					range: "^1.0.0"
				}]
			},
			setupMode: "sync",
			setup(context) {
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const state = context.capabilities.require(MEMENTO_HISTORY_CAPABILITY);
				context.operations.register({
					id: historyOperationIds.undo,
					mode: "mutation",
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				context.operations.register({
					id: historyOperationIds.redo,
					mode: "mutation",
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				for (const operationId of ["history:enable", "history:disable"]) context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				controller = new HistoryPluginController(state, { run: (operationId, body) => context.operations.run(operationId, null, () => body()) }, options, (error, message) => diagnostics.reportWarning(error, message));
				context.disposables.add(state.registerHistoryProvider(historyPluginRef.id, {
					isAvailable: () => {
						var _a;
						return (_a = controller === null || controller === void 0 ? void 0 : controller.isEnabled) !== null && _a !== void 0 ? _a : false;
					},
					commit: (record) => controller === null || controller === void 0 ? void 0 : controller.commit(record)
				}));
				context.capabilities.provide(HISTORY_CAPABILITY, controller, { version: HISTORY_CAPABILITY.version });
				return controller;
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/core/editor-object-kind.js
	function markMaskObject(object, meta) {
		const mask = object;
		mask.editorObjectKind = "mask";
		mask.maskId = meta.maskId;
		mask.maskUid = meta.maskUid;
		mask.maskName = meta.maskName;
		mask.originalAlpha = meta.originalAlpha;
		if (meta.originalStroke !== void 0) mask.originalStroke = meta.originalStroke;
		if (typeof meta.originalStrokeWidth === "number") mask.originalStrokeWidth = meta.originalStrokeWidth;
		return mask;
	}

// dist/esm/core/callback-reporter.js
	function reportWarning(options, error, message) {
		const warningCallback = options.onWarning;
		if (typeof warningCallback !== "function") return;
		try {
			warningCallback(error, message);
		} catch (callbackError) {
			console.warn("[ImageEditor] onWarning callback threw", callbackError);
		}
	}

// dist/esm/core/safe-object-copy.js
	function canCopySafeObjectKey(key) {
		return !isUnsafeObjectKey(key);
	}
	function copySafeOwnProperties(value) {
		if (!value || typeof value !== "object" || Array.isArray(value)) return {};
		const output = Object.create(null);
		for (const [key, nestedValue] of Object.entries(value)) {
			if (!canCopySafeObjectKey(key)) continue;
			output[key] = nestedValue;
		}
		return output;
	}

// dist/esm/mask/mask-style.js
	const SELECTED_STROKE = "#ff0000";
	const SELECTED_STROKE_WIDTH = 1;
	const HOVER_STROKE = "#ff5500";
	const HOVER_STROKE_WIDTH = 2;
	const HOVER_OPACITY_BUMP = .2;
	const DEFAULT_STROKE_FALLBACK = "#ccc";
	const DEFAULT_STROKE_WIDTH_FALLBACK = 1;
	const DEFAULT_ALPHA_FALLBACK = .5;
	function getMaskNormalStyle(mask) {
		var _a;
		const strokeWidth = Number(mask.originalStrokeWidth);
		const opacity = Number(mask.originalAlpha);
		return {
			stroke: (_a = mask.originalStroke) !== null && _a !== void 0 ? _a : DEFAULT_STROKE_FALLBACK,
			strokeWidth: Number.isFinite(strokeWidth) ? strokeWidth : DEFAULT_STROKE_WIDTH_FALLBACK,
			opacity: Number.isFinite(opacity) ? opacity : DEFAULT_ALPHA_FALLBACK
		};
	}
	function getMaskHoverStyle(mask) {
		const opacity = Number(mask.originalAlpha);
		return {
			stroke: HOVER_STROKE,
			strokeWidth: HOVER_STROKE_WIDTH,
			opacity: Math.min((Number.isFinite(opacity) ? opacity : DEFAULT_ALPHA_FALLBACK) + HOVER_OPACITY_BUMP, 1)
		};
	}
	function applyMaskSelectedStyle(mask) {
		mask.set({
			stroke: SELECTED_STROKE,
			strokeWidth: SELECTED_STROKE_WIDTH
		});
	}
	function applyMaskUnselectedStyle(mask) {
		var _a;
		const strokeWidth = Number(mask.originalStrokeWidth);
		mask.set({
			stroke: (_a = mask.originalStroke) !== null && _a !== void 0 ? _a : DEFAULT_STROKE_FALLBACK,
			strokeWidth: Number.isFinite(strokeWidth) ? strokeWidth : DEFAULT_STROKE_WIDTH_FALLBACK
		});
	}
	function attachMaskHoverHandlers(mask) {
		const tagged = mask;
		const mouseover = () => {
			var _a, _b;
			tagged.set(getMaskHoverStyle(tagged));
			if ((_a = tagged.canvas) === null || _a === void 0 ? void 0 : _a.getActiveObjects().includes(tagged)) applyMaskSelectedStyle(tagged);
			(_b = tagged.canvas) === null || _b === void 0 || _b.requestRenderAll();
		};
		const mouseout = () => {
			var _a, _b;
			tagged.set(getMaskNormalStyle(tagged));
			if ((_a = tagged.canvas) === null || _a === void 0 ? void 0 : _a.getActiveObjects().includes(tagged)) applyMaskSelectedStyle(tagged);
			(_b = tagged.canvas) === null || _b === void 0 || _b.requestRenderAll();
		};
		tagged.on("mouseover", mouseover);
		tagged.on("mouseout", mouseout);
		tagged.imageEditorMaskHandlers = {
			mouseover,
			mouseout
		};
	}
	function reattachMaskHoverHandlers(mask) {
		var _a;
		const tagged = mask;
		if (tagged.imageEditorMaskHandlers) {
			try {
				tagged.off("mouseover", tagged.imageEditorMaskHandlers.mouseover);
				tagged.off("mouseout", tagged.imageEditorMaskHandlers.mouseout);
			} catch {}
			delete tagged.imageEditorMaskHandlers;
		}
		const patch = {};
		if (!Number.isFinite(Number(tagged.originalAlpha))) {
			const opacity = Number(tagged.opacity);
			patch.originalAlpha = Number.isFinite(opacity) ? opacity : DEFAULT_ALPHA_FALLBACK;
		}
		if (tagged.originalStroke == null) patch.originalStroke = (_a = tagged.stroke) !== null && _a !== void 0 ? _a : DEFAULT_STROKE_FALLBACK;
		if (!Number.isFinite(Number(tagged.originalStrokeWidth))) {
			const sw = Number(tagged.strokeWidth);
			patch.originalStrokeWidth = Number.isFinite(sw) ? sw : DEFAULT_STROKE_WIDTH_FALLBACK;
		}
		if (Object.keys(patch).length > 0) tagged.set(patch);
		attachMaskHoverHandlers(tagged);
	}
	function detachMaskHoverHandlers(mask) {
		const tagged = mask;
		if (!tagged.imageEditorMaskHandlers) return;
		try {
			tagged.off("mouseover", tagged.imageEditorMaskHandlers.mouseover);
			tagged.off("mouseout", tagged.imageEditorMaskHandlers.mouseout);
		} catch {}
		delete tagged.imageEditorMaskHandlers;
	}

// dist/esm/utils/number.js
	function resolveNumeric(val, axis, fallback, canvas, options) {
		if (typeof val === "number") return Number.isFinite(val) ? val : fallback;
		if (typeof val === "function") {
			const resolved = val(canvas, options);
			return Number.isFinite(resolved) ? resolved : fallback;
		}
		if (typeof val === "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%$/iu.test(val)) {
			const pct = Number(val.slice(0, -1));
			if (!Number.isFinite(pct)) return fallback;
			const dim = axis === "x" ? canvas.getWidth() : canvas.getHeight();
			return Math.floor(dim * (pct / 100));
		}
		return fallback;
	}
	function coercePoint(pt) {
		const coerceCoordinate = (value) => {
			if (value === null || value === void 0 || typeof value === "boolean" || typeof value === "string" && value.trim().length === 0) return NaN;
			const coordinate = Number(value);
			return Number.isFinite(coordinate) ? coordinate : NaN;
		};
		if (Array.isArray(pt)) return {
			x: coerceCoordinate(pt[0]),
			y: coerceCoordinate(pt[1])
		};
		return {
			x: coerceCoordinate(pt.x),
			y: coerceCoordinate(pt.y)
		};
	}

// dist/esm/mask/mask-factory.js
	const POLYGON_AREA_EPSILON = 1e-6;
	const BUILT_IN_MASK_SHAPES = /* @__PURE__ */ new Set([
		"rect",
		"circle",
		"ellipse",
		"polygon"
	]);
	function createMaskUid(maskId) {
		return `mask-${maskId}`;
	}
	function isFabricObjectLike(value) {
		if (!value || typeof value !== "object") return false;
		const candidate = value;
		return typeof candidate.set === "function" && typeof candidate.on === "function";
	}
	function isStyleObject(value) {
		return value !== null && typeof value === "object" && !Array.isArray(value);
	}
	function copyMaskStyles(value) {
		const styles = copySafeOwnProperties(value);
		if (Array.isArray(styles.strokeDashArray)) styles.strokeDashArray = [...styles.strokeDashArray];
		return styles;
	}
	function mergeMaskConfig(defaultMaskConfig, config) {
		const safeDefaultConfig = copySafeOwnProperties(defaultMaskConfig);
		const defaultStyles = safeDefaultConfig.styles;
		delete safeDefaultConfig.onCreate;
		delete safeDefaultConfig.fabricGenerator;
		delete safeDefaultConfig.styles;
		const safeConfig = copySafeOwnProperties(config);
		const configStyles = copyMaskStyles(config.styles);
		const safeDefaultStyles = copyMaskStyles(isStyleObject(defaultStyles) ? defaultStyles : {});
		return {
			...safeDefaultConfig,
			...safeConfig,
			styles: {
				...safeDefaultStyles,
				...configStyles
			}
		};
	}
	function warnInvalidMask(options, reason) {
		reportWarning(options, null, `createMask skipped: ${reason}.`);
	}
	function isBuiltInMaskShape(value) {
		return typeof value === "string" && BUILT_IN_MASK_SHAPES.has(value);
	}
	function resolveMaskShape(options, shape) {
		if (isBuiltInMaskShape(shape)) return shape;
		reportWarning(options, null, `createMask received unsupported shape "${String(shape)}"; using "rect" instead.`);
		return "rect";
	}
	function isResolvableNumericInput(value) {
		if (value === void 0) return true;
		if (typeof value === "number") return Number.isFinite(value);
		if (typeof value === "function") return true;
		if (typeof value === "string" && /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?%$/iu.test(value)) return Number.isFinite(Number.parseFloat(value));
		return false;
	}
	function isFiniteNumber(value) {
		return typeof value === "number" && Number.isFinite(value);
	}
	function validateFiniteField(options, fieldName, value) {
		if (isFiniteNumber(value)) return true;
		warnInvalidMask(options, `${fieldName} must resolve to a finite number`);
		return false;
	}
	function validatePositiveField(options, fieldName, value) {
		if (isFiniteNumber(value) && value > 0) return true;
		warnInvalidMask(options, `${fieldName} must resolve to a positive number`);
		return false;
	}
	function validateNonNegativeField(options, fieldName, value) {
		if (isFiniteNumber(value) && value >= 0) return true;
		warnInvalidMask(options, `${fieldName} must resolve to a non-negative number`);
		return false;
	}
	function validateNumericInputs(options, config) {
		const fields = [
			["width", config.width],
			["height", config.height],
			["rx", config.rx],
			["ry", config.ry],
			["radius", config.radius],
			["left", config.left],
			["top", config.top]
		];
		for (const [fieldName, value] of fields) if (!isResolvableNumericInput(value)) {
			warnInvalidMask(options, `${fieldName} is not a supported numeric value`);
			return false;
		}
		return true;
	}
	function resolveMaskNumericField(options, fieldName, value, axis, fallback, canvas) {
		try {
			return resolveNumeric(value, axis, fallback, canvas, options);
		} catch (error) {
			reportWarning(options, error, `createMask skipped: ${fieldName} resolver threw.`);
			return null;
		}
	}
	function resolvePolygonPoints(options, points) {
		if (!Array.isArray(points) || points.length < 3) {
			warnInvalidMask(options, "polygon masks require at least three points");
			return null;
		}
		if (points.length > 4096) return null;
		const resolvedPoints = points.map(coercePoint);
		if (!resolvedPoints.every((point) => Number.isFinite(point.x) && Number.isFinite(point.y))) {
			warnInvalidMask(options, "polygon points must contain finite x/y values");
			return null;
		}
		if (polygonArea(resolvedPoints) <= POLYGON_AREA_EPSILON) {
			warnInvalidMask(options, "polygon points must describe a non-zero area");
			return null;
		}
		return resolvedPoints;
	}
	function resizeMaskCanvas(context, width, height) {
		if (context.expandCanvasIfNeeded) context.expandCanvasIfNeeded(width, height);
		else context.canvas.setDimensions({
			width,
			height
		});
	}
	function polygonArea(points) {
		let area = 0;
		for (let index = 0; index < points.length; index += 1) {
			const current = points[index];
			const next = points[(index + 1) % points.length];
			area += current.x * next.y - next.x * current.y;
		}
		return Math.abs(area) / 2;
	}
	function prepareMaskConfiguration(context, config) {
		var _a;
		const { options } = context;
		const mergedConfig = mergeMaskConfig(options.defaultMaskConfig, config);
		const requestedShapeType = (_a = mergedConfig.shape) !== null && _a !== void 0 ? _a : "rect";
		if (!validateNumericInputs(options, mergedConfig)) return null;
		const shapeType = typeof config.fabricGenerator === "function" ? requestedShapeType : resolveMaskShape(options, requestedShapeType);
		return {
			mergedConfig,
			resolvedConfig: {
				width: options.defaultMaskWidth,
				height: options.defaultMaskHeight,
				color: "rgba(0,0,0,0.5)",
				alpha: .5,
				gap: 5,
				left: void 0,
				top: void 0,
				angle: 0,
				selectable: true,
				...mergedConfig,
				shape: shapeType
			},
			shapeType
		};
	}
	function resolveMaskPlacement(context, mergedConfig, resolvedConfig) {
		var _a, _b;
		const { canvas, options } = context;
		const firstOffset = 10;
		const previousMask = context.getLastMask();
		if (mergedConfig.left === void 0 && previousMask) {
			previousMask.setCoords();
			const previousBounds = previousMask.getBoundingRect();
			const previousRight = previousBounds.left + previousBounds.width;
			return {
				left: Math.round(previousRight + ((_a = resolvedConfig.gap) !== null && _a !== void 0 ? _a : 5)),
				top: (_b = previousMask.top) !== null && _b !== void 0 ? _b : firstOffset
			};
		}
		const left = resolveMaskNumericField(options, "left", mergedConfig.left, "x", firstOffset, canvas);
		const top = resolveMaskNumericField(options, "top", mergedConfig.top, "y", firstOffset, canvas);
		return left === null || top === null ? null : {
			left,
			top
		};
	}
	function resolveMaskDimensions(context, mergedConfig, resolvedConfig, shapeType) {
		const { canvas, options } = context;
		const width = resolveMaskNumericField(options, "width", mergedConfig.width, "x", options.defaultMaskWidth, canvas);
		const height = resolveMaskNumericField(options, "height", mergedConfig.height, "y", options.defaultMaskHeight, canvas);
		if (width === null || height === null) return null;
		resolvedConfig.width = width;
		resolvedConfig.height = height;
		let rx;
		if (mergedConfig.rx !== void 0) {
			const resolvedRx = resolveMaskNumericField(options, "rx", mergedConfig.rx, "x", 0, canvas);
			if (resolvedRx === null) return null;
			rx = resolvedRx;
		}
		let ry;
		if (mergedConfig.ry !== void 0) {
			const resolvedRy = resolveMaskNumericField(options, "ry", mergedConfig.ry, "y", 0, canvas);
			if (resolvedRy === null) return null;
			ry = resolvedRy;
		}
		let radius;
		if (shapeType === "circle") {
			const resolvedRadius = resolveMaskNumericField(options, "radius", mergedConfig.radius, "x", Math.min(resolvedConfig.width, resolvedConfig.height) / 2, canvas);
			if (resolvedRadius === null) return null;
			radius = resolvedRadius;
		}
		return {
			rx,
			ry,
			radius,
			polygonPoints: shapeType === "polygon" ? resolvePolygonPoints(options, mergedConfig.points) : null
		};
	}
	function validateResolvedMask(options, placement, dimensions, resolvedConfig, shapeType) {
		var _a;
		if (typeof resolvedConfig.color !== "string" || !validateFiniteField(options, "left", placement.left) || !validateFiniteField(options, "top", placement.top) || !validatePositiveField(options, "width", resolvedConfig.width) || !validatePositiveField(options, "height", resolvedConfig.height) || !validateFiniteField(options, "gap", resolvedConfig.gap) || !validateFiniteField(options, "angle", resolvedConfig.angle) || !validateFiniteField(options, "alpha", resolvedConfig.alpha) || resolvedConfig.alpha < 0 || resolvedConfig.alpha > 1) return false;
		const styles = (_a = resolvedConfig.styles) !== null && _a !== void 0 ? _a : {};
		const allowedStyles = /* @__PURE__ */ new Set([
			"fill",
			"stroke",
			"strokeWidth",
			"strokeDashArray",
			"opacity"
		]);
		if (Object.keys(styles).some((key) => !allowedStyles.has(key)) || styles.fill !== void 0 && typeof styles.fill !== "string" || styles.stroke !== void 0 && styles.stroke !== null && typeof styles.stroke !== "string" || styles.strokeWidth !== void 0 && (!Number.isFinite(styles.strokeWidth) || styles.strokeWidth < 0) || styles.opacity !== void 0 && (!Number.isFinite(styles.opacity) || styles.opacity < 0 || styles.opacity > 1) || styles.strokeDashArray != null && (!Array.isArray(styles.strokeDashArray) || styles.strokeDashArray.length > 16 || styles.strokeDashArray.some((entry) => !Number.isFinite(entry) || entry < 0))) {
			warnInvalidMask(options, "styles contain unsupported properties or invalid values");
			return false;
		}
		return !(dimensions.rx !== void 0 && !validateNonNegativeField(options, "rx", dimensions.rx) || dimensions.ry !== void 0 && !validateNonNegativeField(options, "ry", dimensions.ry) || dimensions.radius !== void 0 && !validatePositiveField(options, "radius", dimensions.radius) || shapeType === "polygon" && dimensions.polygonPoints === null);
	}
	function expandMaskCanvas(context, placement, resolvedConfig, bounds) {
		var _a, _b, _c, _d;
		const { canvas, options } = context;
		let preExpandCanvasSize = null;
		if (options.layoutMode === "expand") {
			const requiredWidth = Math.ceil(((_a = bounds === null || bounds === void 0 ? void 0 : bounds.left) !== null && _a !== void 0 ? _a : placement.left) + ((_b = bounds === null || bounds === void 0 ? void 0 : bounds.width) !== null && _b !== void 0 ? _b : resolvedConfig.width) + 10);
			const requiredHeight = Math.ceil(((_c = bounds === null || bounds === void 0 ? void 0 : bounds.top) !== null && _c !== void 0 ? _c : placement.top) + ((_d = bounds === null || bounds === void 0 ? void 0 : bounds.height) !== null && _d !== void 0 ? _d : resolvedConfig.height) + 10);
			const nextWidth = Math.max(canvas.getWidth(), requiredWidth);
			const nextHeight = Math.max(canvas.getHeight(), requiredHeight);
			const maxExportDimension = options.maxExportDimension;
			const maxExportPixels = options.maxExportPixels;
			if (!context.expandCanvasIfNeeded && (typeof maxExportDimension !== "number" || typeof maxExportPixels !== "number" || nextWidth > maxExportDimension || nextHeight > maxExportDimension || !isPixelAreaWithinBudget(nextWidth, nextHeight, maxExportPixels))) {
				warnInvalidMask(options, "canvas expansion exceeds the configured resource budget");
				return null;
			}
			if (nextWidth !== canvas.getWidth() || nextHeight !== canvas.getHeight()) {
				preExpandCanvasSize = {
					width: canvas.getWidth(),
					height: canvas.getHeight()
				};
				resizeMaskCanvas(context, nextWidth, nextHeight);
			}
		}
		return { rollback() {
			if (!preExpandCanvasSize) return;
			try {
				resizeMaskCanvas(context, preExpandCanvasSize.width, preExpandCanvasSize.height);
			} catch (error) {
				reportWarning(options, error, "createMask rollback canvas size failed.");
			}
		} };
	}
	function buildFabricShape(context, config, resolvedConfig, shapeType, placement, dimensions, expansion) {
		var _a, _b, _c, _d, _e, _f, _g, _h;
		const { canvas, options, fabric: fabricModule } = context;
		const { left, top } = placement;
		if (typeof config.fabricGenerator === "function") {
			let generated;
			try {
				generated = config.fabricGenerator(resolvedConfig, canvas, options);
			} catch (error) {
				expansion.rollback();
				reportWarning(options, error, "createMask skipped: fabricGenerator threw.");
				return null;
			}
			if (!isFabricObjectLike(generated)) {
				expansion.rollback();
				reportWarning(options, generated, "createMask skipped: fabricGenerator did not return a Fabric object.");
				return null;
			}
			return generated;
		}
		const originProps = {
			originX: "left",
			originY: "top"
		};
		switch (shapeType) {
			case "circle":
				if (dimensions.radius === void 0) {
					expansion.rollback();
					reportWarning(options, dimensions.radius, "createMask skipped: circle radius is missing.");
					return null;
				}
				return new fabricModule.Circle({
					left,
					top,
					...originProps,
					radius: dimensions.radius,
					fill: resolvedConfig.color,
					opacity: resolvedConfig.alpha,
					angle: (_a = resolvedConfig.angle) !== null && _a !== void 0 ? _a : 0,
					...resolvedConfig.styles
				});
			case "ellipse": return new fabricModule.Ellipse({
				left,
				top,
				...originProps,
				rx: (_b = dimensions.rx) !== null && _b !== void 0 ? _b : resolvedConfig.width / 2,
				ry: (_c = dimensions.ry) !== null && _c !== void 0 ? _c : resolvedConfig.height / 2,
				fill: resolvedConfig.color,
				opacity: resolvedConfig.alpha,
				angle: (_d = resolvedConfig.angle) !== null && _d !== void 0 ? _d : 0,
				...resolvedConfig.styles
			});
			case "polygon": {
				const polygon = new fabricModule.Polygon(dimensions.polygonPoints, {
					...originProps,
					fill: resolvedConfig.color,
					opacity: resolvedConfig.alpha,
					angle: (_e = resolvedConfig.angle) !== null && _e !== void 0 ? _e : 0,
					...resolvedConfig.styles
				});
				polygon.setCoords();
				const boundingRect = polygon.getBoundingRect();
				const deltaX = left - boundingRect.left;
				const deltaY = top - boundingRect.top;
				polygon.set({
					left: ((_f = polygon.left) !== null && _f !== void 0 ? _f : 0) + deltaX,
					top: ((_g = polygon.top) !== null && _g !== void 0 ? _g : 0) + deltaY
				});
				polygon.setCoords();
				return polygon;
			}
			default: return new fabricModule.Rect({
				left,
				top,
				...originProps,
				width: resolvedConfig.width,
				height: resolvedConfig.height,
				fill: resolvedConfig.color,
				opacity: resolvedConfig.alpha,
				angle: (_h = resolvedConfig.angle) !== null && _h !== void 0 ? _h : 0,
				...dimensions.rx !== void 0 ? { rx: dimensions.rx } : {},
				...dimensions.ry !== void 0 ? { ry: dimensions.ry } : {},
				...resolvedConfig.styles
			});
		}
	}
	function applyCommonMaskProperties(context, mask, mergedConfig, resolvedConfig) {
		var _a, _b, _c, _d;
		const { options } = context;
		const maskObject = mask;
		maskObject.selectable = "selectable" in mergedConfig ? !!mergedConfig.selectable : true;
		maskObject.evented = "evented" in mergedConfig ? !!mergedConfig.evented : true;
		maskObject.hasControls = "hasControls" in mergedConfig ? !!mergedConfig.hasControls : true;
		maskObject.transparentCorners = "transparentCorners" in mergedConfig ? !!mergedConfig.transparentCorners : false;
		maskObject.strokeUniform = "strokeUniform" in mergedConfig ? !!mergedConfig.strokeUniform : true;
		maskObject.lockRotation = !options.maskRotatable;
		maskObject.borderColor = (_a = mergedConfig.borderColor) !== null && _a !== void 0 ? _a : "red";
		maskObject.cornerColor = (_b = mergedConfig.cornerColor) !== null && _b !== void 0 ? _b : "black";
		maskObject.cornerSize = (_c = mergedConfig.cornerSize) !== null && _c !== void 0 ? _c : 8;
		const styles = (_d = resolvedConfig.styles) !== null && _d !== void 0 ? _d : {};
		if ("stroke" in styles) maskObject.stroke = styles.stroke;
		else maskObject.stroke = "#ccc";
		if ("strokeWidth" in styles) maskObject.strokeWidth = styles.strokeWidth;
		else maskObject.strokeWidth = 1;
		if ("strokeDashArray" in styles) maskObject.strokeDashArray = styles.strokeDashArray;
		const nextId = context.getMaskCounter() + 1;
		context.setMaskCounter(nextId);
		markMaskObject(maskObject, {
			maskId: nextId,
			maskUid: createMaskUid(nextId),
			maskName: `${options.maskName}${nextId}`,
			originalAlpha: Number(maskObject.opacity),
			originalStroke: maskObject.stroke,
			originalStrokeWidth: maskObject.strokeWidth
		});
		attachMaskHoverHandlers(maskObject);
		return maskObject;
	}
	function finalizeMaskAttachment(context, config, resolvedConfig, maskObject) {
		const { canvas, options } = context;
		context.setLastMask(maskObject);
		placeMaskObject(canvas, maskObject);
		if (resolvedConfig.selectable !== false) canvas.setActiveObject(maskObject);
		canvas.renderAll();
		if (typeof config.onCreate === "function") try {
			config.onCreate(maskObject, canvas);
		} catch (error) {
			reportWarning(options, error, "createMask onCreate callback threw.");
		}
		return maskObject;
	}
	function createMask(context, config = {}) {
		const { canvas, options } = context;
		if (!canvas) return null;
		const prepared = prepareMaskConfiguration(context, config);
		if (!prepared) return null;
		const { mergedConfig, resolvedConfig, shapeType } = prepared;
		const placement = resolveMaskPlacement(context, mergedConfig, resolvedConfig);
		if (!placement) return null;
		const dimensions = resolveMaskDimensions(context, mergedConfig, resolvedConfig, shapeType);
		if (!dimensions) return null;
		if (!validateResolvedMask(options, placement, dimensions, resolvedConfig, shapeType)) return null;
		const mask = buildFabricShape(context, config, resolvedConfig, shapeType, placement, dimensions, { rollback() {} });
		if (!mask) return null;
		if (mask.canvas || !isSafeSerializedFabricObject(mask.toObject(), { rootTypes: [
			"rect",
			"circle",
			"ellipse",
			"polygon"
		] }) || typeof mask.fill !== "string" || mask.stroke !== null && typeof mask.stroke !== "string" || !Number.isFinite(mask.opacity) || mask.opacity < 0 || mask.opacity > 1 || !Number.isFinite(mask.strokeWidth) || mask.strokeWidth < 0 || mask.width <= 0 || mask.height <= 0 || ["rx", "ry"].some((key) => {
			const value = Reflect.get(mask, key);
			return value !== void 0 && (typeof value !== "number" || !Number.isFinite(value) || value < 0);
		})) {
			if (!mask.canvas) mask.dispose();
			warnInvalidMask(options, "generated masks must use supported persistent shapes and properties");
			return null;
		}
		mask.setCoords();
		const bounds = mask.getBoundingRect();
		if (![
			bounds.left,
			bounds.top,
			bounds.width,
			bounds.height
		].every(Number.isFinite) || bounds.width <= 0 || bounds.height <= 0) {
			mask.dispose();
			warnInvalidMask(options, "generated mask bounds must be finite and positive");
			return null;
		}
		try {
			if (!expandMaskCanvas(context, placement, resolvedConfig, bounds)) {
				mask.dispose();
				return null;
			}
		} catch (error) {
			mask.dispose();
			throw error;
		}
		return finalizeMaskAttachment(context, config, resolvedConfig, applyCommonMaskProperties(context, mask, mergedConfig, resolvedConfig));
	}

// dist/esm/mask/mask-label-manager.js
	function removeLabelForMask(context, mask) {
		if (!context.canvas || !mask.labelObject) return;
		try {
			if (context.canvas.getObjects().includes(mask.labelObject)) context.canvas.remove(mask.labelObject);
		} catch {}
		try {
			delete mask.labelObject;
		} catch {}
	}
	function createLabelForMask(context, mask) {
		var _a;
		const { canvas, options, fabric: fabricModule } = context;
		if (!canvas || !options.maskLabelOnSelect) return;
		removeLabelForMask(context, mask);
		let labelTextObject = null;
		if (typeof options.label.create === "function") try {
			labelTextObject = options.label.create(mask, fabricModule);
		} catch (error) {
			reportWarning(options, error, "label.create callback threw.");
			labelTextObject = null;
		}
		if (!labelTextObject) {
			const indexForGetText = Math.max(0, mask.maskId - 1);
			let labelText = mask.maskName;
			if (typeof options.label.getText === "function") try {
				labelText = options.label.getText(mask, indexForGetText);
			} catch (error) {
				reportWarning(options, error, "label.getText callback threw.");
				labelText = mask.maskName;
			}
			const textOptions = {
				left: 0,
				top: 0,
				...(_a = options.label.textOptions) !== null && _a !== void 0 ? _a : {},
				originX: "left",
				originY: "top"
			};
			labelTextObject = new fabricModule.FabricText(labelText, textOptions);
		}
		markSessionObject(labelTextObject, "maskLabel");
		labelTextObject.maskLabel = true;
		mask.labelObject = labelTextObject;
		placeSessionObject(canvas, labelTextObject);
		syncMaskLabel(context, mask);
	}
	function syncMaskLabel(context, mask) {
		var _a, _b, _c;
		const { canvas, options } = context;
		if (!canvas || !options.maskLabelOnSelect || !mask.labelObject) return;
		mask.setCoords();
		const coords = (_a = mask.getCoords) === null || _a === void 0 ? void 0 : _a.call(mask);
		if (!(coords === null || coords === void 0 ? void 0 : coords.length)) return;
		const tl = coords[0];
		if (!tl) return;
		const center = mask.getCenterPoint();
		const vx = center.x - tl.x;
		const vy = center.y - tl.y;
		const dist = Math.sqrt(vx * vx + vy * vy) || 1;
		const offset = Math.max(0, (_b = options.maskLabelOffset) !== null && _b !== void 0 ? _b : 3);
		mask.labelObject.set({
			left: tl.x + vx / dist * offset,
			top: tl.y + vy / dist * offset,
			angle: (_c = mask.angle) !== null && _c !== void 0 ? _c : 0,
			originX: "left",
			originY: "top",
			visible: true
		});
		mask.labelObject.setCoords();
		canvas.requestRenderAll();
	}
	function showLabelForMask(context, mask) {
		if (!context.options.maskLabelOnSelect) return;
		if (!mask.labelObject) createLabelForMask(context, mask);
		if (mask.labelObject) {
			mask.labelObject.visible = true;
			syncMaskLabel(context, mask);
		}
	}
	function hideAllMaskLabels(context) {
		const { canvas } = context;
		if (!canvas) return;
		const objs = canvas.getObjects();
		objs.filter((o) => o.maskLabel).forEach((l) => {
			try {
				canvas.remove(l);
			} catch {}
		});
		objs.filter(isMaskObject$1).forEach((o) => {
			try {
				delete o.labelObject;
			} catch {}
		});
	}

// dist/esm/plugins/mask/mask-controller.js
	const MASK_PLUGIN_ID = "plugin:mask";
	const MAX_MASK_OBJECT_BYTES = 524288;
	const MASK_SERIALIZED_OBJECT_PROPERTIES = [
		"hasControls",
		"selectable",
		"evented",
		"strokeUniform",
		"lockRotation",
		"transparentCorners",
		"borderColor",
		"cornerColor",
		"cornerSize"
	];
	const DEFAULT_LABEL = Object.freeze({
		getText: (mask) => mask.maskName,
		textOptions: Object.freeze({
			fontFamily: "monospace",
			fontSize: 12,
			fill: "#ffffff",
			backgroundColor: "rgba(0, 0, 0, 0.75)"
		})
	});
	function positive(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : fallback;
	}
	function nonNegative(value, fallback) {
		return typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
	}
	function resolveMaskPluginOptions(options = {}) {
		var _a, _b, _c;
		return Object.freeze({
			defaultWidth: positive(options.defaultWidth, 50),
			defaultHeight: positive(options.defaultHeight, 80),
			defaultConfig: Object.freeze({ ...(_a = options.defaultConfig) !== null && _a !== void 0 ? _a : {} }),
			rotatable: options.rotatable === true,
			label: options.label === false ? false : Object.freeze({
				...DEFAULT_LABEL,
				...options.label,
				textOptions: Object.freeze({
					...DEFAULT_LABEL.textOptions,
					...(_b = options.label) === null || _b === void 0 ? void 0 : _b.textOptions
				})
			}),
			labelOffset: nonNegative(options.labelOffset, 3),
			exportByDefault: options.exportByDefault !== false,
			listOrder: options.listOrder === "back-to-front" ? "back-to-front" : "front-to-back",
			bindToImageTransform: options.bindToImageTransform === true,
			namePrefix: ((_c = options.namePrefix) === null || _c === void 0 ? void 0 : _c.trim()) || "mask",
			...options.onChange ? { onChange: options.onChange } : {}
		});
	}
	function isMaskObject(value) {
		return Reflect.get(value, "editorObjectKind") === "mask" && typeof Reflect.get(value, "maskId") === "number" && typeof Reflect.get(value, "maskUid") === "string" && typeof Reflect.get(value, "maskName") === "string";
	}
	function isSerializedMaskData(value) {
		if (!value || typeof value !== "object") return false;
		const candidate = value;
		try {
			const objectDescriptor = Object.getOwnPropertyDescriptor(value, "object");
			if (!objectDescriptor || !("value" in objectDescriptor)) return false;
			const serializedObject = objectDescriptor.value;
			return isSafeSerializedFabricObject(serializedObject, { rootTypes: [
				"rect",
				"circle",
				"ellipse",
				"polygon"
			] }) && new TextEncoder().encode(JSON.stringify(serializedObject)).byteLength <= MAX_MASK_OBJECT_BYTES && Number.isSafeInteger(candidate.maskId) && Number(candidate.maskId) > 0 && typeof candidate.maskUid === "string" && candidate.maskUid.length > 0 && typeof candidate.maskName === "string" && typeof candidate.originalAlpha === "number" && Number.isFinite(candidate.originalAlpha) && (candidate.originalStroke === void 0 || candidate.originalStroke === null || typeof candidate.originalStroke === "string");
		} catch {
			return false;
		}
	}
	function isPlainRecord$4(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function isFiniteOverlayStatePoint(value) {
		return isPlainRecord$4(value) && typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y);
	}
	function maskStateKind(object) {
		if (object.isType("Rect", "rect")) return "rect";
		if (object.isType("Circle", "circle")) return "circle";
		if (object.isType("Ellipse", "ellipse")) return "ellipse";
		if (object.isType("Polygon", "polygon")) return "polygon";
		const constructorName = object.constructor.name || "unknown";
		throw new CoreRuntimeError(`[ImageEditor] Mask kind "${constructorName}" cannot be persisted.`);
	}
	function normalizedPolygonPoints(object) {
		const candidate = Reflect.get(object, "points");
		const points = Array.isArray(candidate) ? Array.from(candidate) : null;
		if (!points || points.length < 3 || points.length > 4096) return null;
		if (!points.every(isFiniteOverlayStatePoint)) return null;
		const xs = points.map((point) => point.x);
		const ys = points.map((point) => point.y);
		const left = Math.min(...xs);
		const top = Math.min(...ys);
		const width = Math.max(...xs) - left;
		const height = Math.max(...ys) - top;
		if (!(width > 0) || !(height > 0)) return null;
		return Object.freeze(points.map((point) => Object.freeze({
			x: (point.x - left) / width,
			y: (point.y - top) / height
		})));
	}
	function isMaskStateData(value) {
		if (!isPlainRecord$4(value) || value.version !== 1) return false;
		const validKind = value.kind === "rect" || value.kind === "circle" || value.kind === "ellipse" || value.kind === "polygon";
		const validPoints = value.points === null || Array.isArray(value.points) && value.points.length >= 3 && value.points.length <= 4096 && value.points.every((point) => isPlainRecord$4(point) && typeof point.x === "number" && Number.isFinite(point.x) && typeof point.y === "number" && Number.isFinite(point.y));
		return validKind && Number.isSafeInteger(value.maskId) && Number(value.maskId) > 0 && typeof value.name === "string" && value.name.length > 0 && value.name.length <= 128 && typeof value.fill === "string" && value.fill.length <= 128 && typeof value.opacity === "number" && Number.isFinite(value.opacity) && value.opacity >= 0 && value.opacity <= 1 && (value.stroke === null || typeof value.stroke === "string" && value.stroke.length <= 128) && typeof value.strokeWidth === "number" && Number.isFinite(value.strokeWidth) && value.strokeWidth >= 0 && (value.strokeDashArray === null || Array.isArray(value.strokeDashArray) && value.strokeDashArray.length <= 32 && value.strokeDashArray.every((entry) => typeof entry === "number" && Number.isFinite(entry) && entry >= 0)) && typeof value.cornerRadiusX === "number" && Number.isFinite(value.cornerRadiusX) && value.cornerRadiusX >= 0 && typeof value.cornerRadiusY === "number" && Number.isFinite(value.cornerRadiusY) && value.cornerRadiusY >= 0 && validPoints && (value.kind === "polygon" ? value.points !== null : value.points === null) && typeof value.hasControls === "boolean" && typeof value.selectable === "boolean" && typeof value.evented === "boolean";
	}
	var MaskPluginController = class {
		constructor(host, state, overlay, disposables, options) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "overlay", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: overlay
			});
			Object.defineProperty(this, "disposables", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: disposables
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "counter", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "lastMask", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "attached", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "selectedMaskBeforeGeometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "lastInteractionNotification", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "factoryOptions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			const factoryOptions = {
				layoutMode: host.layoutMode,
				defaultMaskWidth: options.defaultWidth,
				defaultMaskHeight: options.defaultHeight,
				defaultMaskConfig: options.defaultConfig,
				maskRotatable: options.rotatable,
				maskLabelOnSelect: options.label !== false,
				maskLabelOffset: options.labelOffset,
				maskName: options.namePrefix,
				maskListOrder: options.listOrder,
				label: options.label === false ? DEFAULT_LABEL : options.label,
				onWarning: (error, message) => host.reportWarning(error, message)
			};
			this.factoryOptions = Object.freeze(factoryOptions);
			this.disposables.add(overlay.registerKind({
				id: "mask:object",
				ownerPluginId: MASK_PLUGIN_ID,
				classify: isMaskObject,
				getPersistentId: (object) => isMaskObject(object) && object.maskUid ? object.maskUid : null,
				setPersistentId: (object, id) => {
					if (isMaskObject(object)) object.maskUid = id;
				},
				exportByDefault: this.options.exportByDefault,
				persistence: {
					mode: "persistent",
					codec: {
						type: "mask:object",
						version: "1.0.0",
						serialize: (object) => this.serializeMask(object),
						validate: isSerializedMaskData,
						deserialize: (data, context) => this.deserializeMask(data, context.fabric)
					}
				},
				stateCodec: {
					type: "mask:object",
					version: "1.0.0",
					serialize: (object, context) => {
						if (!isMaskObject(object)) throw new CoreRuntimeError("[ImageEditor] Mask State Codec received a non-mask.");
						const kind = maskStateKind(object);
						const metadata = object.overlayMetadata;
						return Object.freeze({
							geometry: captureOverlayStateBounds(object, context),
							metadata: isPlainRecord$4(metadata) ? Object.freeze({ ...metadata }) : Object.freeze({}),
							data: Object.freeze({
								version: 1,
								kind,
								maskId: object.maskId,
								name: object.maskName,
								fill: typeof object.fill === "string" ? object.fill : "#000000",
								opacity: Number.isFinite(object.opacity) ? object.opacity : 1,
								stroke: typeof object.stroke === "string" ? object.stroke : null,
								strokeWidth: context.toImageNormalizedScalar(Number(object.strokeWidth) || 0),
								strokeDashArray: Array.isArray(object.strokeDashArray) ? Object.freeze(object.strokeDashArray.map((entry) => context.toImageNormalizedScalar(entry))) : null,
								cornerRadiusX: context.toImageNormalizedScalar((Number(Reflect.get(object, "rx")) || 0) * Math.abs(object.scaleX)),
								cornerRadiusY: context.toImageNormalizedScalar((Number(Reflect.get(object, "ry")) || 0) * Math.abs(object.scaleY)),
								points: kind === "polygon" ? normalizedPolygonPoints(object) : null,
								hasControls: object.hasControls === true,
								selectable: object.selectable !== false,
								evented: object.evented !== false
							})
						});
					},
					validate: (value) => isOverlayStateBoundsGeometry(value.geometry) && isMaskStateData(value.data) && isPlainRecord$4(value.metadata),
					deserialize: (value, context) => {
						if (!isOverlayStateBoundsGeometry(value.geometry) || !isMaskStateData(value.data) || !isPlainRecord$4(value.metadata)) throw new CoreRuntimeError("[ImageEditor] Serialized Mask State data is malformed.");
						const data = value.data;
						const common = {
							left: 0,
							top: 0,
							originX: "left",
							originY: "top",
							fill: data.fill,
							opacity: data.opacity,
							stroke: data.stroke,
							strokeWidth: context.toCanvasScalar(data.strokeWidth),
							strokeDashArray: data.strokeDashArray ? data.strokeDashArray.map((entry) => context.toCanvasScalar(entry)) : null,
							hasControls: data.hasControls,
							selectable: data.selectable,
							evented: data.evented,
							strokeUniform: true
						};
						let object;
						if (data.kind === "circle") object = new this.host.fabric.Circle({
							...common,
							radius: .5
						});
						else if (data.kind === "ellipse") object = new this.host.fabric.Ellipse({
							...common,
							rx: .5,
							ry: .5
						});
						else if (data.kind === "polygon") object = new this.host.fabric.Polygon(data.points.map((point) => ({
							x: point.x,
							y: point.y
						})), common);
						else object = new this.host.fabric.Rect({
							...common,
							width: 1,
							height: 1,
							rx: context.toCanvasScalar(data.cornerRadiusX),
							ry: context.toCanvasScalar(data.cornerRadiusY)
						});
						const mask = object;
						mask.editorObjectKind = "mask";
						mask.maskId = data.maskId;
						mask.maskUid = `mask-state-${data.maskId}`;
						mask.maskName = data.name;
						mask.originalAlpha = data.opacity;
						mask.originalStroke = data.stroke;
						mask.originalStrokeWidth = context.toCanvasScalar(data.strokeWidth);
						mask.overlayMetadata = Object.freeze({ ...value.metadata });
						mask.lockRotation = !this.options.rotatable;
						restoreOverlayStateBounds(mask, value.geometry, context, this.host.fabric);
						if (data.kind === "rect") mask.set({
							rx: context.toCanvasScalar(data.cornerRadiusX) / Math.abs(mask.scaleX),
							ry: context.toCanvasScalar(data.cornerRadiusY) / Math.abs(mask.scaleY)
						});
						reattachMaskHoverHandlers(mask);
						return mask;
					}
				}
			}));
			this.disposables.add(overlay.registerGeometryPolicy({
				id: "mask:geometry",
				kind: "mask:object",
				ownerPluginId: MASK_PLUGIN_ID,
				supports: (mutation) => mutation.kind === "crop" || options.bindToImageTransform && mutation.kind === "transform",
				prepare: () => this.captureSelectionBeforeGeometry(),
				synchronize: () => this.synchronizeAfterGeometry()
			}));
			this.disposables.add(overlay.registerExportRenderer({
				id: "mask:export",
				kind: "mask:object",
				ownerPluginId: MASK_PLUGIN_ID,
				order: 100,
				render: async ({ source, targetCanvas }) => {
					const clone = await source.clone();
					clone.set({
						visible: true,
						opacity: 1,
						fill: "#000000",
						stroke: null,
						strokeWidth: 0,
						selectable: false,
						evented: false
					});
					targetCanvas.add(clone);
				}
			}));
			this.disposables.add(overlay.registerInteractionPolicy({
				id: "mask:interaction",
				kind: "mask:object",
				ownerPluginId: MASK_PLUGIN_ID,
				preview: (object) => {
					if (isMaskObject(object) && this.host.getCanvas()) syncMaskLabel(this.labelContext(), object);
				},
				synchronize: (object, context) => {
					if (isMaskObject(object) && object.labelObject && this.host.getCanvas()) syncMaskLabel(this.labelContext(), object);
					if (this.lastInteractionNotification !== context.descriptor.id) {
						this.lastInteractionNotification = context.descriptor.id;
						this.notifyChange();
					}
				}
			}));
			this.disposables.add(state.registerTransientObject(MASK_PLUGIN_ID, (object) => {
				return object.maskLabel === true;
			}));
			this.disposables.add(state.registerSlice({
				id: MASK_PLUGIN_ID,
				version: 1,
				capturePolicy: "always",
				capture: () => Object.freeze({ counter: this.counter }),
				validate: (value) => {
					const counter = value === null || value === void 0 ? void 0 : value.counter;
					return Number.isSafeInteger(counter) && Number(counter) >= 0 ? {
						valid: true,
						value: { counter: Number(counter) }
					} : {
						valid: false,
						message: "Mask counter state is malformed."
					};
				},
				restore: (value) => {
					this.counter = value.counter;
					this.lastMask = this.findLatestMask();
					this.reattachRuntimeState();
				},
				clearState: () => {
					this.counter = 0;
					this.lastMask = null;
					this.removeLabels();
				}
			}));
			this.disposables.add(overlay.onSelectionChange(() => this.synchronizeSelection()));
			if (host.getCanvas()) this.attach();
		}
		attach() {
			this.assertActive("attach Mask plugin");
			if (this.attached) return;
			this.attached = true;
			this.reattachRuntimeState();
		}
		create(config = {}) {
			return this.overlay.mutate({
				id: `mask:create:${++this.mutationSequence}`,
				operationId: "mask:create",
				action: "create",
				metadata: Object.freeze({ pluginId: MASK_PLUGIN_ID }),
				mutate: () => {
					this.synchronizeCounterFromCanvas();
					const mask = createMask(this.createContext(), config);
					if (!mask) throw new CoreRuntimeError("[ImageEditor] Mask configuration is invalid.");
					return mask;
				},
				affectedObjects: (mask) => [mask],
				synchronize: () => {
					this.synchronizeSelection();
				}
			});
		}
		getAll() {
			const masks = this.overlay.list({
				kinds: ["mask:object"],
				includeHidden: true,
				includeLocked: true
			}).filter(isMaskObject);
			if (this.options.listOrder === "front-to-back") masks.reverse();
			return Object.freeze(masks);
		}
		remove(id) {
			const object = this.overlay.getByPersistentId(id);
			if (!object || !isMaskObject(object)) return Promise.reject(new CoreRuntimeError(`[ImageEditor] Mask "${id}" was not found.`));
			return this.overlay.mutate({
				id: `mask:remove:${++this.mutationSequence}`,
				operationId: "mask:remove",
				action: "delete",
				objectIds: [id],
				metadata: Object.freeze({ pluginId: MASK_PLUGIN_ID }),
				mutate: () => this.removeMaskObject(object)
			});
		}
		removeSelected() {
			const ids = this.overlay.getSelection().ids.filter((id) => {
				const object = this.overlay.getByPersistentId(id);
				return object ? isMaskObject(object) : false;
			});
			if (ids.length === 0) return Promise.resolve();
			return this.overlay.mutate({
				id: `mask:remove-selected:${++this.mutationSequence}`,
				operationId: "mask:remove",
				action: "delete",
				objectIds: ids,
				metadata: Object.freeze({ pluginId: MASK_PLUGIN_ID }),
				mutate: () => {
					for (const id of ids) {
						const object = this.overlay.getByPersistentId(id);
						if (object && isMaskObject(object)) this.removeMaskObject(object);
					}
				}
			});
		}
		removeAll() {
			const masks = [...this.getAll()];
			if (masks.length === 0) return Promise.resolve();
			return this.overlay.mutate({
				id: `mask:remove-all:${++this.mutationSequence}`,
				operationId: "mask:remove-all",
				action: "delete",
				objectIds: masks.map((mask) => mask.maskUid),
				metadata: Object.freeze({
					pluginId: MASK_PLUGIN_ID,
					objectCount: masks.length
				}),
				mutate: () => {
					for (const mask of masks) this.removeMaskObject(mask);
					this.counter = 0;
					this.lastMask = null;
				}
			});
		}
		flatten(options) {
			return this.overlay.flatten({
				kinds: ["mask:object"],
				includeHidden: false,
				includeLocked: true
			}, options).then(() => {
				this.lastMask = this.findLatestMask();
				this.notifyChange();
			});
		}
		resetForImage() {
			this.counter = 0;
			this.lastMask = null;
			this.removeLabels();
		}
		dispose() {
			var _a;
			if (this.disposed) return;
			const canvas = this.host.getCanvas();
			this.removeLabels();
			for (const object of (_a = canvas === null || canvas === void 0 ? void 0 : canvas.getObjects()) !== null && _a !== void 0 ? _a : []) if (isMaskObject(object)) detachMaskHoverHandlers(object);
			this.attached = false;
			this.disposed = true;
		}
		createContext() {
			return {
				fabric: this.host.fabric,
				canvas: this.host.requireCanvas("create a mask"),
				options: this.factoryOptions,
				getLastMask: () => this.lastMask,
				setLastMask: (mask) => {
					this.lastMask = mask;
				},
				getMaskCounter: () => this.counter,
				setMaskCounter: (counter) => {
					this.counter = counter;
				},
				expandCanvasIfNeeded: (width, height) => this.host.resizeCanvas(width, height)
			};
		}
		labelContext() {
			return {
				fabric: this.host.fabric,
				canvas: this.host.requireCanvas("synchronize mask labels"),
				options: this.factoryOptions
			};
		}
		serializeMask(object) {
			if (!isMaskObject(object)) throw new CoreRuntimeError("[ImageEditor] Mask serializer received a non-mask.");
			const serializedMask = object;
			return Object.freeze({
				object: object.toObject(MASK_SERIALIZED_OBJECT_PROPERTIES),
				maskId: object.maskId,
				maskUid: object.maskUid,
				maskName: object.maskName,
				originalAlpha: object.originalAlpha,
				...object.originalStroke === void 0 ? {} : { originalStroke: object.originalStroke },
				...object.originalStrokeWidth === void 0 ? {} : { originalStrokeWidth: object.originalStrokeWidth },
				...serializedMask.overlayPersistentId === void 0 ? {} : { overlayPersistentId: serializedMask.overlayPersistentId },
				overlayMetadata: serializedMask.overlayMetadata
			});
		}
		async deserializeMask(data, fabricModule) {
			if (!isSerializedMaskData(data)) throw new CoreRuntimeError("[ImageEditor] Serialized Mask data is malformed.");
			const object = (await fabricModule.util.enlivenObjects([data.object]))[0];
			if (!object) throw new CoreRuntimeError("[ImageEditor] Fabric did not restore a Mask object.");
			const mask = object;
			mask.editorObjectKind = "mask";
			mask.maskId = data.maskId;
			mask.maskUid = data.maskUid;
			mask.maskName = data.maskName;
			mask.originalAlpha = data.originalAlpha;
			if (data.originalStroke === void 0) delete mask.originalStroke;
			else mask.originalStroke = data.originalStroke;
			if (data.originalStrokeWidth === void 0) delete mask.originalStrokeWidth;
			else mask.originalStrokeWidth = data.originalStrokeWidth;
			const serializedMask = mask;
			if (data.overlayPersistentId === void 0) delete serializedMask.overlayPersistentId;
			else serializedMask.overlayPersistentId = data.overlayPersistentId;
			serializedMask.overlayMetadata = data.overlayMetadata;
			mask.lockRotation = !this.options.rotatable;
			reattachMaskHoverHandlers(mask);
			return mask;
		}
		synchronizeSelection() {
			if (!this.attached || this.disposed) return;
			const masks = this.getAll();
			for (const mask of masks) {
				applyMaskUnselectedStyle(mask);
				removeLabelForMask(this.labelContext(), mask);
			}
			const selection = this.overlay.getSelection();
			if (selection.ids.length !== 1) return;
			const selected = this.overlay.getByPersistentId(selection.ids[0]);
			if (!selected || !isMaskObject(selected)) return;
			applyMaskSelectedStyle(selected);
			showLabelForMask(this.labelContext(), selected);
		}
		syncLabels() {
			if (!this.attached || this.disposed) return;
			for (const mask of this.getAll()) if (mask.labelObject) syncMaskLabel(this.labelContext(), mask);
		}
		captureSelectionBeforeGeometry() {
			const selection = this.overlay.getSelection();
			if (selection.ids.length !== 1) {
				this.selectedMaskBeforeGeometry = null;
				return;
			}
			const selected = this.overlay.getByPersistentId(selection.ids[0]);
			this.selectedMaskBeforeGeometry = selected && isMaskObject(selected) ? selected.maskUid : null;
		}
		synchronizeAfterGeometry() {
			this.syncLabels();
			const selectedId = this.selectedMaskBeforeGeometry;
			this.selectedMaskBeforeGeometry = null;
			if (!selectedId || this.options.label === false) return;
			const selected = this.overlay.getByPersistentId(selectedId);
			if (!selected || !isMaskObject(selected)) return;
			showLabelForMask(this.labelContext(), selected);
			syncMaskLabel(this.labelContext(), selected);
		}
		removeLabels() {
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			hideAllMaskLabels({
				fabric: this.host.fabric,
				canvas,
				options: this.factoryOptions
			});
		}
		reattachRuntimeState() {
			if (!this.attached) return;
			for (const mask of this.getAll()) reattachMaskHoverHandlers(mask);
			this.synchronizeSelection();
		}
		synchronizeCounterFromCanvas() {
			const canvas = this.host.getCanvas();
			if (!canvas) return;
			for (const object of canvas.getObjects()) if (isMaskObject(object)) this.counter = Math.max(this.counter, object.maskId);
		}
		removeMaskObject(mask) {
			var _a;
			removeLabelForMask(this.labelContext(), mask);
			detachMaskHoverHandlers(mask);
			const canvas = this.host.requireCanvas("remove a mask");
			const canvasWithSelection = canvas;
			if ((typeof canvasWithSelection.getActiveObjects === "function" ? canvasWithSelection.getActiveObjects() : [(_a = canvasWithSelection.getActiveObject) === null || _a === void 0 ? void 0 : _a.call(canvasWithSelection)].filter((object) => !!object)).includes(mask)) canvas.discardActiveObject();
			canvas.remove(mask);
			if (this.lastMask === mask) this.lastMask = this.findLatestMask();
			this.host.requestRender();
		}
		findLatestMask() {
			let latest = null;
			for (const mask of this.getAll()) if (!latest || mask.maskId > latest.maskId) latest = mask;
			return latest;
		}
		notifyChange() {
			var _a, _b;
			try {
				(_b = (_a = this.options).onChange) === null || _b === void 0 || _b.call(_a, this.getAll());
			} catch (error) {
				this.host.reportWarning(error, "Mask onChange callback failed.");
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new CoreRuntimeError(`[ImageEditor] Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/plugins/mask/index.js
	const maskPluginRef = definePluginRef("plugin:mask", "1.0.0");
	function maskPlugin(options = {}) {
		const resolved = resolveMaskPluginOptions(options);
		let controller = null;
		return definePlugin({
			ref: maskPluginRef,
			manifest: {
				id: maskPluginRef.id,
				version: "1.0.0",
				apiVersion: maskPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins: [overlayFoundationRef],
				requires: [
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_PRESENTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_RESIZE_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: OVERLAY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: OVERLAY_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"fabric:custom-class"
				]
			},
			setupMode: "sync",
			setup(context) {
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const presentation = context.capabilities.require(CORE_PRESENTATION_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const resize = context.capabilities.require(CANVAS_RESIZE_CAPABILITY);
				const state = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const overlay = context.capabilities.require(OVERLAY_CAPABILITY);
				const overlayRegistration = context.capabilities.require(OVERLAY_REGISTRATION_CAPABILITY);
				const host = Object.freeze({
					...diagnostics,
					backgroundColor: presentation.backgroundColor,
					get layoutMode() {
						return presentation.layoutMode;
					},
					...fabricRuntime,
					...canvas,
					...render,
					...resize
				});
				for (const operationId of [
					"mask:create",
					"mask:remove",
					"mask:remove-all"
				]) context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				});
				controller = new MaskPluginController(host, state, Object.freeze({
					...overlay,
					...overlayRegistration
				}), context.disposables, resolved);
				return controller;
			},
			onInit() {
				controller === null || controller === void 0 || controller.attach();
			},
			onImageCleared() {
				controller === null || controller === void 0 || controller.resetForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/filters/filters-errors.js
	var FilterDefinitionError = class extends TypeError {
		constructor(message, path = "$") {
			super(`[ImageEditor] ${message}`);
			Object.defineProperty(this, "path", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: path
			});
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "FILTER_DEFINITION_INVALID"
			});
			this.name = "FilterDefinitionError";
		}
	};
	var FiltersPreviewMissingError = class extends Error {
		constructor() {
			super("[ImageEditor] Cannot commit Filters without definitions or an active preview.");
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "FILTERS_PREVIEW_MISSING"
			});
			this.name = "FiltersPreviewMissingError";
		}
	};
	var FiltersPluginDisposedError = class extends Error {
		constructor(operation) {
			super(`[ImageEditor] Cannot ${operation} after Filters Plugin disposal.`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "FILTERS_PLUGIN_DISPOSED"
			});
			this.name = "FiltersPluginDisposedError";
		}
	};
	var FilterImplementationError = class extends Error {
		constructor(filterType, cause) {
			super(`[ImageEditor] Fabric cannot apply the "${filterType}" Filter.`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "FILTER_IMPLEMENTATION_UNAVAILABLE"
			});
			Object.defineProperty(this, "cause", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.name = "FilterImplementationError";
			this.cause = cause;
		}
	};
	var FilterBakeValidationError = class extends Error {
		constructor(message, cause) {
			super(`[ImageEditor] ${message}`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "FILTER_BAKE_INVALID"
			});
			Object.defineProperty(this, "cause", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.name = "FilterBakeValidationError";
			this.cause = cause;
		}
	};

// dist/esm/plugins/filters/filter-definitions.js
	const MAX_SUPPORTED_FILTER_COUNT = 8;
	const SUPPORTED_FILTER_TYPES = Object.freeze([
		"brightness",
		"contrast",
		"saturation",
		"grayscale",
		"sepia",
		"vintage",
		"blur",
		"sharpen"
	]);
	const numericRanges = Object.freeze({
		brightness: [-1, 1],
		contrast: [-1, 1],
		saturation: [-1, 1],
		blur: [0, 1],
		sharpen: [0, 1]
	});
	function isRecord$7(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function validateKeys(value, allowed, path) {
		for (const key of Reflect.ownKeys(value)) {
			if (typeof key !== "string") throw new FilterDefinitionError("Filter definition contains an unsupported symbol key.", path);
			if (isUnsafeObjectKey(key)) throw new FilterDefinitionError(`Filter definition contains dangerous key "${key}".`, path);
			if (!allowed.includes(key)) throw new FilterDefinitionError(`Filter definition contains unknown key "${key}".`, path);
			const descriptor = Object.getOwnPropertyDescriptor(value, key);
			if (!descriptor || !("value" in descriptor)) throw new FilterDefinitionError(`Filter definition property "${key}" must be a data property.`, path);
		}
	}
	function normalizeMaxFilterCount(value) {
		const maxFilterCount = value !== null && value !== void 0 ? value : 8;
		if (!Number.isSafeInteger(maxFilterCount) || maxFilterCount < 1 || maxFilterCount > 8) throw new FilterDefinitionError(`maxFilterCount must be an integer from 1 to ${8}.`, "$.maxFilterCount");
		return maxFilterCount;
	}
	function normalizeDefinition(value, index) {
		const path = `$[${index}]`;
		if (!isRecord$7(value)) throw new FilterDefinitionError("Each Filter definition must be a plain object.", path);
		validateKeys(value, ["type", "value"], path);
		const type = value.type;
		if (typeof type !== "string" || !SUPPORTED_FILTER_TYPES.includes(type)) throw new FilterDefinitionError(`Unknown Filter type "${String(type)}".`, `${path}.type`);
		if (type === "grayscale" || type === "sepia" || type === "vintage") {
			validateKeys(value, ["type"], path);
			return Object.freeze({ type });
		}
		if (typeof value.value !== "number" || !Number.isFinite(value.value)) throw new FilterDefinitionError("Filter value must be finite.", `${path}.value`);
		const numericType = type;
		const [minimum, maximum] = numericRanges[numericType];
		if (value.value < minimum || value.value > maximum) throw new FilterDefinitionError(`${type} value must be within [${minimum}, ${maximum}].`, `${path}.value`);
		if (value.value === 0) return null;
		return Object.freeze({
			type: numericType,
			value: value.value
		});
	}
	function normalizeFilterDefinitions(value, limits = {}) {
		if (!Array.isArray(value)) throw new FilterDefinitionError("Filter definitions must be an array.");
		const maxFilterCount = normalizeMaxFilterCount(limits.maxFilterCount);
		if (value.length > maxFilterCount) throw new FilterDefinitionError(`Filter count exceeds ${maxFilterCount}.`);
		const definitionByType = /* @__PURE__ */ new Map();
		const seenTypes = /* @__PURE__ */ new Set();
		for (let index = 0; index < value.length; index += 1) {
			const definition = normalizeDefinition(value[index], index);
			const type = value[index].type;
			if (seenTypes.has(type)) throw new FilterDefinitionError(`Duplicate Filter type "${type}" is not supported.`, `$[${index}].type`);
			seenTypes.add(type);
			if (definition) definitionByType.set(definition.type, definition);
		}
		return Object.freeze(SUPPORTED_FILTER_TYPES.flatMap((type) => {
			const definition = definitionByType.get(type);
			return definition ? [definition] : [];
		}));
	}
	function areFilterDefinitionsEqual(left, right) {
		if (left.length !== right.length) return false;
		return left.every((definition, index) => {
			const candidate = right[index];
			if (!candidate || definition.type !== candidate.type) return false;
			return !("value" in definition) || "value" in candidate && definition.value === candidate.value;
		});
	}

// dist/esm/plugins/filters/fabric-filter-factory.js
	function getFilterRegistry(fabric) {
		var _a;
		return (_a = fabric.filters) !== null && _a !== void 0 ? _a : {};
	}
	function createFilter(registry, definition) {
		let constructorName;
		let options;
		switch (definition.type) {
			case "brightness":
				constructorName = "Brightness";
				options = { brightness: definition.value };
				break;
			case "contrast":
				constructorName = "Contrast";
				options = { contrast: definition.value };
				break;
			case "saturation":
				constructorName = "Saturation";
				options = { saturation: definition.value };
				break;
			case "grayscale":
				constructorName = "Grayscale";
				break;
			case "sepia":
				constructorName = "Sepia";
				break;
			case "vintage":
				constructorName = "Vintage";
				break;
			case "blur":
				constructorName = "Blur";
				options = { blur: definition.value };
				break;
			case "sharpen": {
				constructorName = "Convolute";
				const strength = definition.value;
				options = { matrix: [
					0,
					-strength,
					0,
					-strength,
					1 + 4 * strength,
					-strength,
					0,
					-strength,
					0
				] };
				break;
			}
		}
		const FilterConstructor = registry[constructorName];
		if (!FilterConstructor) throw new FilterImplementationError(definition.type);
		try {
			return new FilterConstructor(options);
		} catch (error) {
			throw new FilterImplementationError(definition.type, error);
		}
	}
	function createFabricFilters(fabric, definitions) {
		const registry = getFilterRegistry(fabric);
		return definitions.map((definition) => createFilter(registry, definition));
	}
	function applyFilterDefinitions(fabric, image, definitions) {
		var _a, _b;
		image.filters = [...createFabricFilters(fabric, definitions)];
		try {
			image.applyFilters();
			image.dirty = true;
		} catch (error) {
			const type = (_b = (_a = definitions[definitions.length - 1]) === null || _a === void 0 ? void 0 : _a.type) !== null && _b !== void 0 ? _b : "brightness";
			image.filters = [];
			throw new FilterImplementationError(type, error);
		}
	}

// dist/esm/utils/error.js
	function hasErrorName(error, expectedName) {
		if (typeof error !== "object" && typeof error !== "function" || error === null) return false;
		try {
			return Reflect.get(error, "name") === expectedName;
		} catch {
			return false;
		}
	}

// dist/esm/plugins/filters/filtered-image-renderer.js
	function abortError$1(message) {
		return new DOMException(message, "AbortError");
	}
	function throwIfAborted(signal) {
		var _a;
		if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : abortError$1("Filter rendering was aborted.");
	}
	function disposeFabricImage(image) {
		if (!image) return;
		image.dispose();
	}
	function copyBaseImagePresentation(source, target, options = {}) {
		var _a;
		target.set({
			left: source.left,
			top: source.top,
			scaleX: source.scaleX,
			scaleY: source.scaleY,
			angle: source.angle,
			skewX: source.skewX,
			skewY: source.skewY,
			flipX: source.flipX,
			flipY: source.flipY,
			originX: source.originX,
			originY: source.originY,
			opacity: source.opacity,
			visible: source.visible,
			selectable: options.transient ? false : source.selectable,
			evented: options.transient ? false : source.evented,
			hasControls: options.transient ? false : source.hasControls,
			hoverCursor: source.hoverCursor,
			excludeFromExport: options.transient ? true : source.excludeFromExport,
			backgroundColor: (_a = options.backgroundColor) !== null && _a !== void 0 ? _a : source.backgroundColor
		});
		target.setCoords();
	}
	async function createFilteredImageClone(fabric, baseImage, definitions, signal, backgroundColor) {
		throwIfAborted(signal);
		const clone = await baseImage.clone();
		try {
			throwIfAborted(signal);
			applyFilterDefinitions(fabric, clone, definitions);
			copyBaseImagePresentation(baseImage, clone, {
				...backgroundColor === void 0 ? {} : { backgroundColor },
				transient: true
			});
			throwIfAborted(signal);
			return clone;
		} catch (error) {
			disposeFabricImage(clone);
			throw error;
		}
	}
	function normalizeFilterBakeOptions(options, sourceMimeType) {
		var _a;
		if (options !== void 0 && (typeof options !== "object" || options === null)) throw new FilterBakeValidationError("Filter bake options must be an object.");
		const record = options !== null && options !== void 0 ? options : {};
		for (const key of Object.keys(record)) {
			if (isUnsafeObjectKey(key)) throw new FilterBakeValidationError(`Filter bake options contain dangerous key "${key}".`);
			if (key !== "format" && key !== "quality") throw new FilterBakeValidationError(`Filter bake options contain unknown key "${key}".`);
		}
		const sourceFormat = sourceMimeType === "image/jpeg" ? "jpeg" : sourceMimeType === "image/webp" ? "webp" : "png";
		const format = (_a = record.format) !== null && _a !== void 0 ? _a : sourceFormat;
		if (format !== "png" && format !== "jpeg" && format !== "webp") throw new FilterBakeValidationError("Filter bake format must be png, jpeg, or webp.");
		const quality = record.quality;
		if (quality !== void 0 && (typeof quality !== "number" || !Number.isFinite(quality))) throw new FilterBakeValidationError("Filter bake quality must be finite.");
		if (typeof quality === "number" && (quality < 0 || quality > 1)) throw new FilterBakeValidationError("Filter bake quality must be within [0, 1].");
		return Object.freeze({
			format,
			...quality === void 0 ? {} : { quality },
			mimeType: format === "jpeg" ? "image/jpeg" : `image/${format}`
		});
	}
	async function decodeBakedImage(fabric, dataUrl, timeoutMs, signal) {
		var _a;
		const controller = new AbortController();
		const abort = () => controller.abort(signal.reason);
		signal.addEventListener("abort", abort, { once: true });
		if (signal.aborted) abort();
		const timeout = setTimeout(() => controller.abort(new FilterBakeValidationError("Filtered Raster decode timed out.")), timeoutMs);
		try {
			return await settleAbortable(fabric.FabricImage.fromURL(dataUrl, {
				crossOrigin: "anonymous",
				signal: controller.signal
			}), controller.signal, (lateImage) => lateImage.dispose());
		} catch (error) {
			if (controller.signal.aborted) throw (_a = controller.signal.reason) !== null && _a !== void 0 ? _a : error;
			throw new FilterBakeValidationError("Filtered Raster decode failed.", error);
		} finally {
			clearTimeout(timeout);
			signal.removeEventListener("abort", abort);
		}
	}
	async function renderBakedImage(fabric, baseImage, definitions, options, imageInfo, policy, signal) {
		var _a;
		const normalizedOptions = normalizeFilterBakeOptions(options, (_a = imageInfo === null || imageInfo === void 0 ? void 0 : imageInfo.mimeType) !== null && _a !== void 0 ? _a : null);
		const width = Number(baseImage.width);
		const height = Number(baseImage.height);
		if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) throw new FilterBakeValidationError("Base Image dimensions are invalid.");
		const pixelBudget = Math.min(policy.maxInputPixels, policy.maxExportPixels);
		if (width > policy.maxExportDimension || height > policy.maxExportDimension || !isPixelAreaWithinBudget(width, height, pixelBudget)) throw new FilterBakeValidationError("Filtered Raster dimensions exceed the Core policy.");
		const clone = await createFilteredImageClone(fabric, baseImage, definitions, signal, rasterBackground(normalizedOptions.format, String(baseImage.backgroundColor || "transparent")));
		let replacement = null;
		try {
			throwIfAborted(signal);
			let dataUrl;
			try {
				dataUrl = clone.toDataURL({
					format: normalizedOptions.format,
					...normalizedOptions.quality === void 0 ? {} : { quality: normalizedOptions.quality },
					multiplier: 1,
					withoutTransform: true,
					withoutShadow: true,
					enableRetinaScaling: false
				});
			} catch (error) {
				if (hasErrorName(error, "SecurityError")) throw new FilterBakeValidationError("Filtered Raster pixels cannot be exported because canvas access is blocked.", error);
				throw error;
			}
			const output = inspectRasterOutput(dataUrl);
			if (output.bytes > policy.maxInputBytes) throw new FilterBakeValidationError("Filtered Raster exceeds the Core input budget.");
			replacement = await decodeBakedImage(fabric, dataUrl, policy.imageLoadTimeoutMs, signal);
			throwIfAborted(signal);
			if (replacement.width !== width || replacement.height !== height) throw new FilterBakeValidationError("Filtered Raster dimensions changed during decode.");
			copyBaseImagePresentation(baseImage, replacement);
			return Object.freeze({
				image: replacement,
				mimeType: output.mimeType
			});
		} catch (error) {
			disposeFabricImage(replacement);
			throw error;
		} finally {
			disposeFabricImage(clone);
		}
	}

// dist/esm/plugins/filters/filters-controller.js
	const FILTERS_STATE_SCHEMA = "image-editor.filters";
	const FILTERS_STATE_VERSION = 1;
	function createState(definitions) {
		return Object.freeze({
			schema: FILTERS_STATE_SCHEMA,
			version: FILTERS_STATE_VERSION,
			filters: definitions
		});
	}
	const emptyDefinitions = Object.freeze([]);
	const emptyState = createState(emptyDefinitions);
	function normalizeConfiguration$1(options) {
		var _a, _b;
		normalizeFilterDefinitions([], { maxFilterCount: (_a = options.maxFilterCount) !== null && _a !== void 0 ? _a : 8 });
		return Object.freeze({ maxFilterCount: (_b = options.maxFilterCount) !== null && _b !== void 0 ? _b : 8 });
	}
	function isRecord$6(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function validateStateKeys(value) {
		for (const key of Object.keys(value)) {
			if (isUnsafeObjectKey(key)) return `Filters state contains dangerous key "${key}".`;
			if (key !== "schema" && key !== "version" && key !== "filters") return `Filters state contains unknown key "${key}".`;
		}
		return null;
	}
	function abortError(message) {
		return new DOMException(message, "AbortError");
	}
	function operationAbortReason(signal, fallback) {
		var _a;
		return (_a = signal.reason) !== null && _a !== void 0 ? _a : abortError(fallback);
	}
	var FiltersController = class {
		constructor(host, operations, mutations, raster, options) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "operations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: operations
			});
			Object.defineProperty(this, "mutations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: mutations
			});
			Object.defineProperty(this, "raster", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: raster
			});
			Object.defineProperty(this, "configuration", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "committedState", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: emptyState
			});
			Object.defineProperty(this, "previewDefinitions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "committedVisual", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "committedSource", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "previewVisual", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "previewSource", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "transientImages", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "previewSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.configuration = normalizeConfiguration$1(options);
		}
		get isPreviewing() {
			return this.previewDefinitions !== null;
		}
		getState() {
			this.assertActive("read Filter state");
			return this.committedState;
		}
		hasVisibleState() {
			this.assertActive("inspect visible Filter state");
			return this.committedState.filters.length > 0;
		}
		getConfiguration() {
			this.assertActive("read Filter configuration");
			return this.configuration;
		}
		subscribe(listener) {
			this.assertActive("subscribe to Filter status");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Filters status listener must be a function.");
			this.listeners.add(listener);
			return createDisposable(() => {
				this.listeners.delete(listener);
			});
		}
		async preview(filters) {
			this.assertActive("preview Filters");
			const requestedDefinitions = this.normalizeDefinitions(filters);
			const sequence = ++this.previewSequence;
			await this.operations.run("filters:preview", async (operationSignal) => {
				const definitions = this.normalizeDefinitions(requestedDefinitions);
				this.assertImageLoaded("preview Filters");
				const baseImage = this.host.getBaseImage();
				if (!baseImage) throw new Error("[ImageEditor] Cannot preview Filters without a Base Image.");
				if (definitions.length > 0) await this.waitForPreviewFrame(operationSignal);
				const candidate = definitions.length === 0 ? null : await createFilteredImageClone(this.host.fabric, baseImage, definitions, operationSignal, this.host.backgroundColor);
				if (this.disposed || operationSignal.aborted || sequence !== this.previewSequence) {
					disposeFabricImage(candidate);
					throw operationAbortReason(operationSignal, "Filter preview became stale.");
				}
				try {
					this.installPreview(candidate, baseImage, definitions);
				} catch (error) {
					disposeFabricImage(candidate);
					throw error;
				}
			});
		}
		waitForPreviewFrame(signal) {
			var _a;
			const view = (_a = this.host.getCanvas()) === null || _a === void 0 ? void 0 : _a.getElement().ownerDocument.defaultView;
			if (!(view === null || view === void 0 ? void 0 : view.requestAnimationFrame)) return Promise.resolve();
			return new Promise((resolve, reject) => {
				let frame = null;
				const cleanup = () => {
					if (frame !== null) view.cancelAnimationFrame(frame);
					clearTimeout(timeout);
					signal.removeEventListener("abort", abort);
				};
				const finish = () => {
					cleanup();
					resolve();
				};
				const abort = () => {
					cleanup();
					reject(operationAbortReason(signal, "Filter preview was aborted."));
				};
				const timeout = setTimeout(finish, 50);
				signal.addEventListener("abort", abort, { once: true });
				if (signal.aborted) abort();
				else frame = view.requestAnimationFrame(finish);
			});
		}
		cancelPreview() {
			this.assertActive("cancel Filter preview");
			this.previewSequence += 1;
			return this.operations.run("filters:cancel-preview", async (signal) => {
				if (signal.aborted) throw operationAbortReason(signal, "Filter preview cancellation aborted.");
				this.cancelPreviewSession(true);
			});
		}
		async commit(filters) {
			this.assertActive("commit Filters");
			const usesPreview = filters === void 0;
			if (usesPreview && this.previewDefinitions === null) throw new FiltersPreviewMissingError();
			const definitions = usesPreview ? this.previewDefinitions : this.normalizeDefinitions(filters);
			if (areFilterDefinitionsEqual(definitions, this.committedState.filters)) {
				await this.cancelPreview();
				return;
			}
			if (!usesPreview) {
				this.previewSequence += 1;
				this.cancelPreviewSession(true);
			}
			const previousState = this.committedState;
			let promotePreviewAfterCommit = false;
			const transactionId = `filters:commit:${++this.mutationSequence}`;
			await this.mutations.run({
				id: transactionId,
				kind: "plugin-state",
				operationId: "filters:commit",
				conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
				metadata: Object.freeze({ filterCount: definitions.length }),
				mutate: () => {
					this.committedState = createState(this.normalizeDefinitions(definitions));
					return this.committedState;
				},
				synchronize: async (_result, context) => {
					if (usesPreview && this.previewDefinitions !== null && areFilterDefinitionsEqual(this.previewDefinitions, definitions)) {
						promotePreviewAfterCommit = true;
						return;
					}
					await this.replaceCommittedVisual(definitions, context.signal);
				},
				validate: () => this.validateBaseImageInvariant(transactionId),
				describeCommit: () => Object.freeze({ filterCount: definitions.length }),
				...usesPreview ? { rollback: () => {
					this.committedState = previousState;
					promotePreviewAfterCommit = false;
				} } : {}
			});
			if (promotePreviewAfterCommit) this.promotePreview();
			this.emitStatus();
		}
		async clear() {
			this.assertActive("clear Filters");
			if (this.committedState.filters.length === 0) {
				await this.cancelPreview();
				return;
			}
			this.previewSequence += 1;
			this.cancelPreviewSession(true);
			const transactionId = `filters:clear:${++this.mutationSequence}`;
			await this.mutations.run({
				id: transactionId,
				kind: "plugin-state",
				operationId: "filters:clear",
				conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
				mutate: () => {
					this.committedState = emptyState;
				},
				synchronize: () => this.replaceCommittedVisual(emptyDefinitions),
				validate: () => this.validateBaseImageInvariant(transactionId),
				describeCommit: () => Object.freeze({ filterCount: 0 })
			});
			this.emitStatus();
		}
		async bake(options) {
			await this.bakeIntoBase(null, options);
		}
		async bakeIntoBase(parent, options) {
			var _a, _b, _c, _d, _e, _f, _g;
			this.assertActive("bake Filters");
			normalizeFilterBakeOptions(options, (_b = (_a = this.host.getImageInfo()) === null || _a === void 0 ? void 0 : _a.mimeType) !== null && _b !== void 0 ? _b : null);
			const definitions = this.committedState.filters;
			if (definitions.length === 0) {
				if (parent) {
					this.previewSequence += 1;
					this.cancelPreviewSession(true);
				} else await this.cancelPreview();
				return Object.freeze({
					didBake: false,
					mimeType: (_d = (_c = this.host.getImageInfo()) === null || _c === void 0 ? void 0 : _c.mimeType) !== null && _d !== void 0 ? _d : null
				});
			}
			this.previewSequence += 1;
			this.cancelPreviewSession(true);
			const baseImage = this.host.getBaseImage();
			if (!baseImage) throw new Error("[ImageEditor] Cannot bake Filters without a Base Image.");
			const baseScale = this.host.getBaseImageScale();
			let replacement = null;
			let committed = false;
			const transactionId = `filters:bake:${++this.mutationSequence}`;
			let mimeType = (_f = (_e = this.host.getImageInfo()) === null || _e === void 0 ? void 0 : _e.mimeType) !== null && _f !== void 0 ? _f : null;
			try {
				await this.mutations.run({
					id: transactionId,
					kind: "compound",
					operationId: (_g = parent === null || parent === void 0 ? void 0 : parent.operationId) !== null && _g !== void 0 ? _g : "filters:bake",
					conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
					...parent ? { parent } : {},
					metadata: Object.freeze({ filterCount: definitions.length }),
					mutate: async (context) => {
						const baked = await renderBakedImage(this.host.fabric, baseImage, definitions, options, this.host.getImageInfo(), this.host.getImageResourcePolicy(), context.signal);
						replacement = baked.image;
						mimeType = baked.mimeType;
						this.raster.replaceBaseImage(context, baked.image, {
							baseScale,
							mimeType: baked.mimeType
						});
						this.committedState = emptyState;
						return baked.image;
					},
					synchronize: () => this.replaceCommittedVisual(emptyDefinitions),
					validate: (image) => {
						if (!parent && this.host.getBaseImage() !== image) throw new Error("Raster Commit did not retain the baked Base Image.");
						if (this.committedState.filters.length !== 0) throw new Error("Raster Commit did not clear the baked Filter state.");
						this.validateBaseImageInvariant(transactionId);
					},
					describeCommit: () => Object.freeze({ filterCount: definitions.length })
				});
				committed = true;
				disposeFabricImage(baseImage);
				this.emitStatus();
				return Object.freeze({
					didBake: true,
					mimeType
				});
			} finally {
				if (!committed && replacement && this.host.getBaseImage() !== replacement) disposeFabricImage(replacement);
			}
		}
		async configure(patch) {
			this.assertActive("configure Filters");
			await this.operations.run("filters:configure", async (signal) => {
				if (signal.aborted) throw operationAbortReason(signal, "Filter configuration aborted.");
				const next = this.normalizeConfigurationPatch(patch);
				this.configuration = next;
				this.emitStatus();
			});
		}
		captureState() {
			return this.committedState;
		}
		validateState(value) {
			if (!isRecord$6(value)) return {
				valid: false,
				message: "Filters state must be an object."
			};
			const keyFailure = validateStateKeys(value);
			if (keyFailure) return {
				valid: false,
				message: keyFailure
			};
			if (value.schema !== FILTERS_STATE_SCHEMA) return {
				valid: false,
				message: `Filters state schema must be "${FILTERS_STATE_SCHEMA}".`
			};
			if (value.version !== FILTERS_STATE_VERSION) return {
				valid: false,
				message: `Filters state version ${String(value.version)} is unsupported.`
			};
			try {
				return {
					valid: true,
					value: createState(this.normalizeDefinitions(value.filters))
				};
			} catch (error) {
				return {
					valid: false,
					message: error instanceof Error ? error.message : "Filters state is malformed.",
					...error instanceof FilterDefinitionError ? { path: error.path } : {}
				};
			}
		}
		async restoreState(state, context) {
			this.previewSequence += 1;
			this.cancelPreviewSession(false);
			await this.replaceCommittedVisual(state.filters, context.signal);
			this.committedState = createState(state.filters);
			this.emitStatus();
		}
		clearState() {
			this.previewSequence += 1;
			this.cancelPreviewSession(false);
			this.committedState = emptyState;
			this.disposeCommittedVisual();
			this.host.requestRender();
			this.emitStatus();
		}
		ownsTransient(object) {
			return this.transientImages.has(object);
		}
		renderExport(canvas, options) {
			if (this.committedState.filters.length === 0) return;
			const baseImage = canvas.getObjects().find((object) => object instanceof this.host.fabric.FabricImage && Reflect.get(object, "editorObjectKind") === "baseImage");
			if (!baseImage) throw new Error("[ImageEditor] Filters export requires a Base Image.");
			applyFilterDefinitions(this.host.fabric, baseImage, this.committedState.filters);
		}
		async synchronizeAfterCommittedMutation() {
			if (this.disposed) return;
			const baseImage = this.host.getBaseImage();
			if (!baseImage) {
				this.clearForImage();
				return;
			}
			const committedVisualIsCurrent = this.committedState.filters.length === 0 ? this.committedVisual === null : this.committedVisual !== null && this.committedSource === baseImage;
			const previewVisualIsCurrent = this.previewDefinitions === null || this.previewDefinitions.length === 0 ? this.previewVisual === null : this.previewVisual !== null && this.previewSource === baseImage;
			if (committedVisualIsCurrent && previewVisualIsCurrent) {
				if (this.committedVisual) copyBaseImagePresentation(baseImage, this.committedVisual, {
					backgroundColor: this.host.backgroundColor,
					transient: true
				});
				if (this.previewVisual) copyBaseImagePresentation(baseImage, this.previewVisual, {
					backgroundColor: this.host.backgroundColor,
					transient: true
				});
				this.host.requestRender();
				return;
			}
			this.previewSequence += 1;
			this.cancelPreviewSession(true);
			await this.replaceCommittedVisual(this.committedState.filters);
		}
		clearForImage() {
			if (this.disposed) return;
			this.previewSequence += 1;
			this.previewDefinitions = null;
			this.disposePreviewVisual();
			this.disposeCommittedVisual();
			this.committedState = emptyState;
			this.host.requestRender();
			this.emitStatus();
		}
		dispose() {
			if (this.disposed) return;
			this.previewSequence += 1;
			this.previewDefinitions = null;
			this.disposePreviewVisual();
			this.disposeCommittedVisual();
			this.listeners.clear();
			this.disposed = true;
		}
		normalizeDefinitions(value) {
			return normalizeFilterDefinitions(value, { maxFilterCount: this.configuration.maxFilterCount });
		}
		normalizeConfigurationPatch(patch) {
			var _a, _b, _c;
			if (!isRecord$6(patch)) throw new TypeError("[ImageEditor] Filters configuration patch must be a plain object.");
			for (const key of Object.keys(patch)) {
				if (isUnsafeObjectKey(key)) throw new TypeError(`[ImageEditor] Filters configuration contains dangerous key "${key}".`);
				if (key !== "maxFilterCount") throw new TypeError(`[ImageEditor] Filters configuration contains unknown key "${key}".`);
			}
			const maxFilterCount = (_a = patch.maxFilterCount) !== null && _a !== void 0 ? _a : this.configuration.maxFilterCount;
			normalizeFilterDefinitions([], { maxFilterCount });
			const requiredCount = Math.max(this.committedState.filters.length, (_c = (_b = this.previewDefinitions) === null || _b === void 0 ? void 0 : _b.length) !== null && _c !== void 0 ? _c : 0);
			if (maxFilterCount < requiredCount) throw new TypeError(`[ImageEditor] maxFilterCount cannot be lower than the active Filter count ${requiredCount}.`);
			return Object.freeze({ maxFilterCount });
		}
		installPreview(candidate, source, definitions) {
			if (candidate) this.attachVisual(candidate, source);
			this.detachVisual(this.committedVisual);
			const previous = this.previewVisual;
			this.previewVisual = candidate;
			this.previewSource = candidate ? source : null;
			this.previewDefinitions = definitions;
			if (candidate) this.transientImages.add(candidate);
			this.disposeDetachedVisual(previous);
			this.host.requestRender();
			this.emitStatus();
		}
		cancelPreviewSession(emit) {
			if (this.previewDefinitions === null && this.previewVisual === null) return false;
			this.previewDefinitions = null;
			this.disposePreviewVisual();
			const baseImage = this.host.getBaseImage();
			if (this.committedVisual && baseImage) this.attachVisual(this.committedVisual, baseImage);
			this.host.requestRender();
			if (emit) this.emitStatus();
			return true;
		}
		promotePreview() {
			this.disposeCommittedVisual();
			this.committedVisual = this.previewVisual;
			this.committedSource = this.previewSource;
			this.previewVisual = null;
			this.previewSource = null;
			this.previewDefinitions = null;
			this.host.requestRender();
		}
		async replaceCommittedVisual(definitions, signal = new AbortController().signal) {
			const baseImage = this.host.getBaseImage();
			const candidate = definitions.length === 0 || !baseImage ? null : await createFilteredImageClone(this.host.fabric, baseImage, definitions, signal, this.host.backgroundColor);
			if (signal.aborted) {
				disposeFabricImage(candidate);
				throw operationAbortReason(signal, "Filter synchronization aborted.");
			}
			try {
				if (candidate && baseImage) this.attachVisual(candidate, baseImage);
			} catch (error) {
				disposeFabricImage(candidate);
				throw error;
			}
			const previous = this.committedVisual;
			this.committedVisual = candidate;
			this.committedSource = candidate ? baseImage : null;
			if (candidate) this.transientImages.add(candidate);
			this.disposeDetachedVisual(previous);
			this.host.requestRender();
		}
		attachVisual(image, baseImage) {
			const canvas = this.host.requireCanvas("render Filters");
			copyBaseImagePresentation(baseImage, image, {
				backgroundColor: this.host.backgroundColor,
				transient: true
			});
			placeRasterVisualObject(canvas, image);
		}
		detachVisual(image) {
			const canvas = this.host.getCanvas();
			if (image && (canvas === null || canvas === void 0 ? void 0 : canvas.getObjects().includes(image))) canvas.remove(image);
		}
		disposeDetachedVisual(image) {
			if (!image) return;
			this.detachVisual(image);
			this.transientImages.delete(image);
			disposeFabricImage(image);
		}
		disposePreviewVisual() {
			this.disposeDetachedVisual(this.previewVisual);
			this.previewVisual = null;
			this.previewSource = null;
		}
		disposeCommittedVisual() {
			this.disposeDetachedVisual(this.committedVisual);
			this.committedVisual = null;
			this.committedSource = null;
		}
		validateBaseImageInvariant(transactionId) {
			const canvas = this.host.requireCanvas("validate Filters");
			const baseImage = this.host.getBaseImage();
			const baseImages = canvas.getObjects().filter((object) => object.editorObjectKind === "baseImage");
			if (!baseImage || baseImages.length !== 1 || baseImages[0] !== baseImage) throw new Error(`Filters transaction "${transactionId}" violated the Base Image invariant.`);
		}
		status() {
			var _a, _b;
			return Object.freeze({
				isPreviewing: this.isPreviewing,
				committedFilterCount: this.committedState.filters.length,
				previewFilterCount: (_b = (_a = this.previewDefinitions) === null || _a === void 0 ? void 0 : _a.length) !== null && _b !== void 0 ? _b : 0,
				configuration: this.configuration
			});
		}
		emitStatus() {
			if (this.disposed || this.listeners.size === 0) return;
			const status = this.status();
			for (const listener of [...this.listeners]) try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "A Filters status listener failed.");
			}
		}
		assertImageLoaded(operation) {
			if (!this.host.isImageLoaded()) throw new Error(`[ImageEditor] Cannot ${operation} without a loaded image.`);
		}
		assertActive(operation) {
			if (this.disposed || this.host.isDisposed()) throw new FiltersPluginDisposedError(operation);
		}
	};

// dist/esm/plugins/filters/index.js
	const filtersPluginRef = definePluginRef("plugin:filters", "1.0.0");
	function filtersPlugin(options = {}) {
		let controller = null;
		return definePlugin({
			ref: filtersPluginRef,
			manifest: {
				id: filtersPluginRef.id,
				version: "1.0.0",
				apiVersion: filtersPluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: CORE_STATUS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_PRESENTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: IMAGE_RESOURCE_POLICY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RASTER_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: DOCUMENT_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: EXPORT_CONTRIBUTION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"core:raster-mutation",
					"core:export-contributor"
				]
			},
			setupMode: "sync",
			setup(context) {
				const status = context.capabilities.require(CORE_STATUS_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const presentation = context.capabilities.require(CORE_PRESENTATION_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const resourcePolicy = context.capabilities.require(IMAGE_RESOURCE_POLICY_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const raster = context.capabilities.require(RASTER_MUTATION_CAPABILITY);
				const snapshots = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const mutations = context.capabilities.require(DOCUMENT_MUTATION_CAPABILITY);
				const exports = context.capabilities.require(EXPORT_CONTRIBUTION_CAPABILITY);
				for (const definition of [
					{
						id: "filters:preview",
						mode: "busy",
						conflictDomains: [
							"base-image",
							"export",
							"state"
						],
						reentrancy: "replace"
					},
					{
						id: "filters:cancel-preview",
						mode: "busy",
						conflictDomains: ["state"],
						reentrancy: "replace"
					},
					{
						id: "filters:commit",
						mode: "mutation",
						conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
						reentrancy: "queue"
					},
					{
						id: "filters:clear",
						mode: "mutation",
						conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
						reentrancy: "queue"
					},
					{
						id: "filters:bake",
						mode: "mutation",
						conflictDomains: DOCUMENT_WIDE_MUTATION_CONFLICT_DOMAINS,
						reentrancy: "queue"
					},
					{
						id: "filters:configure",
						mode: "mutation",
						conflictDomains: ["state"],
						reentrancy: "queue"
					}
				]) context.disposables.add(context.operations.register(definition));
				controller = new FiltersController(Object.freeze({
					...status,
					...diagnostics,
					...presentation,
					...fabricRuntime,
					...canvas,
					...baseImage,
					...resourcePolicy,
					...render
				}), Object.freeze({ run: (operationId, task) => context.operations.run(operationId, void 0, (args, operationContext) => {
					return task(operationContext.signal);
				}) }), mutations, raster, options);
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(filtersPluginRef.id);
					return controller;
				};
				const visibleRasterBake = Object.freeze({
					hasVisibleState: () => requireController().hasVisibleState(),
					bakeIntoBase: (parent, bakeOptions) => requireController().bakeIntoBase(parent, bakeOptions)
				});
				context.capabilities.provide(VISIBLE_RASTER_BAKE_CAPABILITY, visibleRasterBake, { version: VISIBLE_RASTER_BAKE_CAPABILITY.version });
				context.disposables.add(snapshots.registerTransientObject(filtersPluginRef.id, (object) => {
					var _a;
					return (_a = controller === null || controller === void 0 ? void 0 : controller.ownsTransient(object)) !== null && _a !== void 0 ? _a : false;
				}));
				context.disposables.add(snapshots.registerSlice({
					id: filtersPluginRef.id,
					version: 1,
					capturePolicy: "always",
					capture: () => requireController().captureState(),
					validate: (value) => requireController().validateState(value),
					restore: (state, restoreContext) => requireController().restoreState(state, restoreContext),
					clearState: () => requireController().clearState()
				}));
				context.disposables.add(exports.register(filtersPluginRef.id, {
					id: "filters:committed",
					order: -100,
					isEnabled: () => requireController().getState().filters.length > 0,
					render: ({ canvas: targetCanvas, options: exportOptions }) => requireController().renderExport(targetCanvas, exportOptions)
				}));
				context.disposables.add(context.events.on("geometry:committed", () => controller === null || controller === void 0 ? void 0 : controller.synchronizeAfterCommittedMutation()));
				context.disposables.add(context.events.on("document:committed", (descriptor) => {
					if (descriptor.operationId.startsWith("filters:")) return;
					return controller === null || controller === void 0 ? void 0 : controller.synchronizeAfterCommittedMutation();
				}));
				return Object.freeze({
					get isPreviewing() {
						return requireController().isPreviewing;
					},
					getState: () => requireController().getState(),
					preview: (definitions) => requireController().preview(definitions),
					commit: (definitions) => requireController().commit(definitions),
					cancelPreview: () => requireController().cancelPreview(),
					clear: () => requireController().clear(),
					bake: (bakeOptions) => requireController().bake(bakeOptions),
					configure: (patch) => requireController().configure(patch),
					getConfiguration: () => requireController().getConfiguration(),
					subscribe: (listener) => requireController().subscribe(listener)
				});
			},
			onImageCleared() {
				controller === null || controller === void 0 || controller.clearForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/crop/crop-errors.js
	var CropError = class extends Error {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "CropError"
			});
		}
	};
	var CropSessionError = class extends CropError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "CropSessionError"
			});
		}
	};
	var CropValidationError = class extends CropError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "CropValidationError"
			});
		}
	};
	var CropIntegrationError = class extends CropError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "CropIntegrationError"
			});
		}
	};

// dist/esm/plugins/crop/crop-geometry.js
	function normalizeCropRotation(value) {
		if (typeof value !== "number" || !Number.isFinite(value)) throw new TypeError("[ImageEditor] Crop rotation must be a finite number.");
		const normalized = (value % 360 + 360) % 360;
		return Math.abs(normalized - 360) < 1e-9 || Math.abs(normalized) < 1e-9 ? 0 : normalized;
	}
	function constrainCropRectToRotation(value, rotationDegrees, limits) {
		let rect = normalizeCropRect(value, limits);
		const rotation = normalizeCropRotation(rotationDegrees);
		if (rotation === 0) return rect;
		const radians = rotation * Math.PI / 180;
		const cosine = Math.abs(Math.cos(radians));
		const sine = Math.abs(Math.sin(radians));
		const rotatedWidth = rect.widthPx * cosine + rect.heightPx * sine;
		const rotatedHeight = rect.widthPx * sine + rect.heightPx * cosine;
		const scale = Math.min(1, limits.widthPx / Math.max(rotatedWidth, 1), limits.heightPx / Math.max(rotatedHeight, 1));
		if (scale < 1) {
			const widthPx = Math.max(limits.minimumWidthPx, Math.floor(rect.widthPx * scale));
			const heightPx = Math.max(limits.minimumHeightPx, Math.floor(rect.heightPx * scale));
			if (widthPx * cosine + heightPx * sine > limits.widthPx + 1e-6 || widthPx * sine + heightPx * cosine > limits.heightPx + 1e-6) throw new TypeError("[ImageEditor] Rotated Crop rectangle cannot satisfy the configured minimum.");
			const centerX = rect.leftPx + rect.widthPx / 2;
			const centerY = rect.topPx + rect.heightPx / 2;
			rect = normalizeCropRect({
				leftPx: Math.max(0, Math.min(limits.widthPx - widthPx, centerX - widthPx / 2)),
				topPx: Math.max(0, Math.min(limits.heightPx - heightPx, centerY - heightPx / 2)),
				widthPx,
				heightPx
			}, limits);
		}
		const extentX = (rect.widthPx * cosine + rect.heightPx * sine) / 2;
		const extentY = (rect.widthPx * sine + rect.heightPx * cosine) / 2;
		const centerX = Math.max(extentX, Math.min(limits.widthPx - extentX, rect.leftPx + rect.widthPx / 2));
		const centerY = Math.max(extentY, Math.min(limits.heightPx - extentY, rect.topPx + rect.heightPx / 2));
		return normalizeCropRect({
			leftPx: Math.max(0, Math.min(limits.widthPx - rect.widthPx, centerX - rect.widthPx / 2)),
			topPx: Math.max(0, Math.min(limits.heightPx - rect.heightPx, centerY - rect.heightPx / 2)),
			widthPx: rect.widthPx,
			heightPx: rect.heightPx
		}, limits);
	}
	function isRecord$5(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function assertFinitePositive(value, label) {
		if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) throw new TypeError(`[ImageEditor] ${label} must be a finite positive number.`);
		return value;
	}
	function normalizeCropAspectRatio(value) {
		if (value === void 0 || value === null || value === "free") return null;
		let ratio;
		if (typeof value === "number") ratio = value;
		else if (typeof value === "string") {
			const match = /^([0-9]+(?:\.[0-9]+)?):([0-9]+(?:\.[0-9]+)?)$/.exec(value);
			if (!match) throw new TypeError("[ImageEditor] Crop aspect ratio string is invalid.");
			ratio = Number(match[1]) / Number(match[2]);
		} else if (isRecord$5(value)) {
			if (Object.keys(value).some((key) => key !== "width" && key !== "height")) throw new TypeError("[ImageEditor] Crop aspect ratio contains unknown keys.");
			ratio = assertFinitePositive(value.width, "Crop aspect ratio width") / assertFinitePositive(value.height, "Crop aspect ratio height");
		} else throw new TypeError("[ImageEditor] Crop aspect ratio is invalid.");
		if (!Number.isFinite(ratio) || ratio <= 0 || ratio < 1e-6 || ratio > 1e6) throw new TypeError("[ImageEditor] Crop aspect ratio must be finite and positive.");
		return ratio;
	}
	function assertImageBounds(bounds) {
		if (!Number.isSafeInteger(bounds.widthPx) || !Number.isSafeInteger(bounds.heightPx) || bounds.widthPx <= 0 || bounds.heightPx <= 0) throw new TypeError("[ImageEditor] Crop image bounds are invalid.");
	}
	function normalizeCropRect(value, limits) {
		assertImageBounds(limits);
		if (!Number.isSafeInteger(limits.minimumWidthPx) || !Number.isSafeInteger(limits.minimumHeightPx) || limits.minimumWidthPx <= 0 || limits.minimumHeightPx <= 0) throw new TypeError("[ImageEditor] Crop rect minimum dimensions are invalid.");
		if (!isRecord$5(value)) throw new TypeError("[ImageEditor] Crop rect must be an object.");
		const allowedKeys = /* @__PURE__ */ new Set([
			"leftPx",
			"topPx",
			"widthPx",
			"heightPx"
		]);
		if (Object.keys(value).some((key) => !allowedKeys.has(key))) throw new TypeError("[ImageEditor] Crop rect contains unknown keys.");
		const left = value.leftPx;
		const top = value.topPx;
		const width = value.widthPx;
		const height = value.heightPx;
		if (typeof left !== "number" || typeof top !== "number" || typeof width !== "number" || typeof height !== "number" || !Number.isFinite(left) || !Number.isFinite(top) || !Number.isFinite(width) || !Number.isFinite(height) || left < 0 || top < 0 || width <= 0 || height <= 0 || left + width > limits.widthPx || top + height > limits.heightPx) throw new TypeError("[ImageEditor] Crop rect must be finite and within image bounds.");
		const leftPx = Math.floor(left);
		const topPx = Math.floor(top);
		const rightPx = Math.min(limits.widthPx, Math.ceil(left + width));
		const bottomPx = Math.min(limits.heightPx, Math.ceil(top + height));
		const widthPx = rightPx - leftPx;
		const heightPx = bottomPx - topPx;
		if (widthPx < limits.minimumWidthPx || heightPx < limits.minimumHeightPx) throw new TypeError("[ImageEditor] Crop rect is smaller than the configured minimum.");
		return Object.freeze({
			leftPx,
			topPx,
			widthPx,
			heightPx
		});
	}
	function fitCropRectToAspectRatio(rect, ratio, bounds) {
		assertImageBounds(bounds);
		const normalizedRatio = normalizeCropAspectRatio(ratio);
		if (normalizedRatio === null) return Object.freeze({ ...rect });
		let width = rect.widthPx;
		let height = rect.heightPx;
		const currentRatio = width / height;
		const ratioMatches = Number.isFinite(currentRatio) && Math.abs(currentRatio - normalizedRatio) <= Math.max(1, normalizedRatio) * 1e-9;
		if (!ratioMatches && currentRatio > normalizedRatio) width = height * normalizedRatio;
		else if (!ratioMatches) height = width / normalizedRatio;
		const centerX = rect.leftPx + rect.widthPx / 2;
		const centerY = rect.topPx + rect.heightPx / 2;
		return normalizeCropRect({
			leftPx: Math.max(0, Math.min(bounds.widthPx - width, centerX - width / 2)),
			topPx: Math.max(0, Math.min(bounds.heightPx - height, centerY - height / 2)),
			widthPx: width,
			heightPx: height
		}, {
			...bounds,
			minimumWidthPx: 1,
			minimumHeightPx: 1
		});
	}

// dist/esm/plugins/crop/crop-overlay-policy.js
	const DEFAULT_OVERLAY_POLICY = Object.freeze({
		preview: "keep",
		apply: "keep"
	});
	function intersectConvexPolygons(left, right) {
		if (left.length < 3 || right.length < 3) return false;
		for (const polygon of [left, right]) for (let index = 0; index < polygon.length; index += 1) {
			const start = polygon[index];
			const end = polygon[(index + 1) % polygon.length];
			if (!start || !end) return false;
			const axisX = -(end.y - start.y);
			const axisY = end.x - start.x;
			if (!Number.isFinite(axisX) || !Number.isFinite(axisY)) return false;
			let leftMinimum = Number.POSITIVE_INFINITY;
			let leftMaximum = Number.NEGATIVE_INFINITY;
			let rightMinimum = Number.POSITIVE_INFINITY;
			let rightMaximum = Number.NEGATIVE_INFINITY;
			for (const point of left) {
				const projection = point.x * axisX + point.y * axisY;
				leftMinimum = Math.min(leftMinimum, projection);
				leftMaximum = Math.max(leftMaximum, projection);
			}
			for (const point of right) {
				const projection = point.x * axisX + point.y * axisY;
				rightMinimum = Math.min(rightMinimum, projection);
				rightMaximum = Math.max(rightMaximum, projection);
			}
			if (leftMaximum <= rightMinimum || rightMaximum <= leftMinimum) return false;
		}
		return true;
	}
	function isRecord$4(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function normalizeCropOverlayPolicy(value) {
		if (value === void 0) return DEFAULT_OVERLAY_POLICY;
		if (!isRecord$4(value)) throw new CropValidationError("Crop overlay policy must be an object.");
		const allowedKeys = /* @__PURE__ */ new Set([
			"preview",
			"apply",
			"kinds"
		]);
		if (Object.keys(value).some((key) => !allowedKeys.has(key))) throw new CropValidationError("Crop overlay policy contains unknown keys.");
		const preview = value.preview;
		const apply = value.apply;
		if (preview !== "keep" && preview !== "hide-participating") throw new CropValidationError("Crop overlay preview policy is invalid.");
		if (apply !== "keep" && apply !== "discard" && apply !== "transform-intersecting") throw new CropValidationError("Crop overlay apply policy is invalid.");
		let kinds;
		if (value.kinds !== void 0) {
			if (!Array.isArray(value.kinds) || value.kinds.length > 64 || value.kinds.some((kind) => typeof kind !== "string" || kind.length === 0 || kind.trim() !== kind || kind.length > 128)) throw new CropValidationError("Crop overlay kinds are invalid.");
			kinds = Object.freeze([...new Set(value.kinds)]);
		}
		return Object.freeze({
			preview,
			apply,
			...kinds ? { kinds } : {}
		});
	}
	function findCropOverlayCandidates(overlay, cropPreview, policy) {
		if (!overlay) return Object.freeze({
			allIds: Object.freeze([]),
			intersectingIds: Object.freeze([])
		});
		const objects = overlay.list({
			...policy.kinds ? { kinds: policy.kinds } : {},
			includeHidden: true,
			includeLocked: true
		});
		const allIds = [];
		const intersectingIds = [];
		for (const object of objects) {
			const classification = overlay.classify(object);
			if (!classification) continue;
			allIds.push(classification.persistentId);
			if (intersectConvexPolygons(cropPreview.getCoords(), object.getCoords())) intersectingIds.push(classification.persistentId);
		}
		return Object.freeze({
			allIds: Object.freeze(allIds),
			intersectingIds: Object.freeze(intersectingIds)
		});
	}
	async function applyCropOverlayPolicy(overlay, canvas, parent, policy, candidates, mutationId) {
		if (!overlay || policy.apply === "keep") return;
		const retained = new Set(candidates.intersectingIds);
		const removeIds = policy.apply === "discard" ? candidates.allIds : candidates.allIds.filter((id) => !retained.has(id));
		if (removeIds.length === 0) return;
		await overlay.mutate({
			id: `${mutationId}:overlay`,
			operationId: cropOperationIds.apply,
			action: "delete",
			objectIds: removeIds,
			parent,
			metadata: Object.freeze({ cropPolicy: policy.apply }),
			mutate: () => {
				for (const id of removeIds) {
					const object = overlay.getByPersistentId(id);
					if (object) canvas.remove(object);
				}
			}
		});
	}

// dist/esm/plugins/crop/crop-renderer.js
	function isRecord$3(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function normalizeCropApplyOptions(value, sourceMimeType) {
		var _a;
		if (value !== void 0 && !isRecord$3(value)) throw new CropValidationError("Crop apply options must be an object.");
		const record = value !== null && value !== void 0 ? value : {};
		const allowedKeys = /* @__PURE__ */ new Set([
			"format",
			"quality",
			"bakeVisibleFilters"
		]);
		if (Object.keys(record).some((key) => !allowedKeys.has(key))) throw new CropValidationError("Crop apply options contain unknown keys.");
		const sourceFormat = sourceMimeType === "image/jpeg" ? "jpeg" : sourceMimeType === "image/webp" ? "webp" : "png";
		const format = (_a = record.format) !== null && _a !== void 0 ? _a : sourceFormat;
		if (format !== "png" && format !== "jpeg" && format !== "webp") throw new CropValidationError("Crop output format must be png, jpeg, or webp.");
		const quality = record.quality;
		if (quality !== void 0 && (typeof quality !== "number" || !Number.isFinite(quality) || quality < 0 || quality > 1)) throw new CropValidationError("Crop output quality must be within [0, 1].");
		if (record.bakeVisibleFilters !== void 0 && typeof record.bakeVisibleFilters !== "boolean") throw new CropValidationError("bakeVisibleFilters must be a boolean.");
		return Object.freeze({
			format,
			allowFormatFallback: record.format === void 0,
			...format !== "png" && quality !== void 0 ? { quality } : {},
			mimeType: format === "jpeg" ? "image/jpeg" : `image/${format}`,
			bakeVisibleFilters: record.bakeVisibleFilters !== false
		});
	}
	async function decodeCropImage(fabric, dataUrl, timeoutMs, signal) {
		var _a;
		const controller = new AbortController();
		const abort = () => controller.abort(signal.reason);
		signal.addEventListener("abort", abort, { once: true });
		if (signal.aborted) abort();
		const timeout = setTimeout(() => controller.abort(new CropValidationError("Crop decode timed out.")), timeoutMs);
		try {
			return await settleAbortable(fabric.FabricImage.fromURL(dataUrl, {
				crossOrigin: "anonymous",
				signal: controller.signal
			}), controller.signal, (lateImage) => lateImage.dispose());
		} catch (error) {
			if (controller.signal.aborted) throw (_a = controller.signal.reason) !== null && _a !== void 0 ? _a : error;
			throw new CropValidationError("Crop decode failed.");
		} finally {
			clearTimeout(timeout);
			signal.removeEventListener("abort", abort);
		}
	}
	function applyCropPresentation(source, target, rect, rotationDegrees) {
		const matrix = source.calcTransformMatrix();
		const offsetX = rect.leftPx + rect.widthPx / 2 - Number(source.width) / 2;
		const offsetY = rect.topPx + rect.heightPx / 2 - Number(source.height) / 2;
		const centerX = matrix[0] * offsetX + matrix[2] * offsetY + matrix[4];
		const centerY = matrix[1] * offsetX + matrix[3] * offsetY + matrix[5];
		target.set({
			left: centerX,
			top: centerY,
			originX: "center",
			originY: "center",
			scaleX: source.scaleX,
			scaleY: source.scaleY,
			angle: (Number(source.angle) || 0) + rotationDegrees,
			skewX: source.skewX,
			skewY: source.skewY,
			flipX: source.flipX,
			flipY: source.flipY,
			opacity: source.opacity,
			visible: source.visible,
			selectable: false,
			evented: false,
			hasControls: false,
			hoverCursor: source.hoverCursor,
			excludeFromExport: source.excludeFromExport,
			backgroundColor: source.backgroundColor
		});
		target.setCoords();
	}
	async function renderCropImage(host, source, rect, rotationDegrees, options, signal) {
		var _a, _b;
		if (signal.aborted) throw signal.reason;
		const policy = host.getImageResourcePolicy();
		const pixelBudget = Math.min(policy.maxInputPixels, policy.maxExportPixels);
		if (rect.widthPx > policy.maxExportDimension || rect.heightPx > policy.maxExportDimension || !isPixelAreaWithinBudget(rect.widthPx, rect.heightPx, pixelBudget)) throw new CropValidationError("Crop dimensions exceed the Core resource policy.");
		const ownerDocument = (_a = source.getElement().ownerDocument) !== null && _a !== void 0 ? _a : globalThis.document;
		if (!ownerDocument) throw new CropValidationError("Crop rendering document is unavailable.");
		const surface = ownerDocument.createElement("canvas");
		surface.width = rect.widthPx;
		surface.height = rect.heightPx;
		const context = surface.getContext("2d");
		if (!context) throw new CropValidationError("Crop rendering context is unavailable.");
		let dataUrl;
		try {
			if (options.format === "jpeg") {
				context.fillStyle = "#ffffff";
				context.fillRect(0, 0, surface.width, surface.height);
			}
			const rotation = normalizeCropRotation(rotationDegrees);
			context.translate(rect.widthPx / 2, rect.heightPx / 2);
			context.rotate(-rotation * Math.PI / 180);
			context.translate(-(rect.leftPx + rect.widthPx / 2), -(rect.topPx + rect.heightPx / 2));
			context.drawImage(source.getElement(), 0, 0, Number(source.width), Number(source.height));
			if (signal.aborted) throw signal.reason;
			dataUrl = surface.toDataURL(options.mimeType, options.format === "png" ? void 0 : options.quality);
		} catch (error) {
			if (signal.aborted) throw (_b = signal.reason) !== null && _b !== void 0 ? _b : error;
			if (hasErrorName(error, "SecurityError")) throw new CropValidationError("Crop pixels cannot be exported because canvas access is blocked.");
			throw error;
		}
		const output = inspectRasterOutput(dataUrl, options.allowFormatFallback ? void 0 : options.mimeType);
		if (output.bytes > policy.maxInputBytes) throw new CropValidationError("Crop output exceeds the Core input budget.");
		const image = await decodeCropImage(host.fabric, dataUrl, policy.imageLoadTimeoutMs, signal);
		try {
			if (image.width !== rect.widthPx || image.height !== rect.heightPx) throw new CropValidationError("Crop dimensions changed during decode.");
			applyCropPresentation(source, image, rect, normalizeCropRotation(rotationDegrees));
			return Object.freeze({
				image,
				mimeType: output.mimeType
			});
		} catch (error) {
			image.dispose();
			throw error;
		}
	}

// dist/esm/plugins/crop/crop-controller.js
	const EMPTY_CANDIDATES = Object.freeze({
		allIds: Object.freeze([]),
		intersectingIds: Object.freeze([])
	});
	function positiveSafeInteger(value, fallback, label) {
		if (value === void 0) return fallback;
		if (!Number.isSafeInteger(value) || Number(value) <= 0) throw new CropValidationError(`${label} must be a positive safe integer.`);
		return Number(value);
	}
	function nonNegativeSafeInteger(value, fallback, label) {
		if (value === void 0) return fallback;
		if (!Number.isSafeInteger(value) || Number(value) < 0) throw new CropValidationError(`${label} must be a non-negative safe integer.`);
		return Number(value);
	}
	function resolveCropConfiguration(options) {
		if (typeof options !== "object" || options === null || Array.isArray(options)) throw new CropValidationError("Crop Plugin options must be an object.");
		const allowedKeys = /* @__PURE__ */ new Set([
			"paddingPx",
			"minimumWidthPx",
			"minimumHeightPx",
			"rotatable"
		]);
		if (Object.keys(options).some((key) => !allowedKeys.has(key))) throw new CropValidationError("Crop Plugin options contain unknown keys.");
		if (options.rotatable !== void 0 && typeof options.rotatable !== "boolean") throw new CropValidationError("Crop rotatable must be a boolean.");
		return Object.freeze({
			paddingPx: nonNegativeSafeInteger(options.paddingPx, 10, "Crop paddingPx"),
			minimumWidthPx: positiveSafeInteger(options.minimumWidthPx, 1, "Crop minimumWidthPx"),
			minimumHeightPx: positiveSafeInteger(options.minimumHeightPx, 1, "Crop minimumHeightPx"),
			rotatable: options.rotatable === true
		});
	}
	function cloneSessionState$1(state) {
		return Object.freeze({
			...state,
			rect: Object.freeze({ ...state.rect }),
			overlayPolicy: Object.freeze({
				...state.overlayPolicy,
				...state.overlayPolicy.kinds ? { kinds: Object.freeze([...state.overlayPolicy.kinds]) } : {}
			})
		});
	}
	function isRecord$2(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function clamp(value, minimum, maximum) {
		return Math.max(minimum, Math.min(maximum, value));
	}
	function cropRectsMatch(left, right) {
		return left.leftPx === right.leftPx && left.topPx === right.topPx && left.widthPx === right.widthPx && left.heightPx === right.heightPx;
	}
	function cropRotationsMatch(left, right) {
		const difference = Math.abs(normalizeCropRotation(left) - normalizeCropRotation(right));
		return Math.min(difference, 360 - difference) < 1e-6;
	}
	var CropController = class {
		constructor(host, geometry, raster, overlay, visibleRasterBake, visibleRasterBakeStatus, configuration) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "geometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: geometry
			});
			Object.defineProperty(this, "raster", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: raster
			});
			Object.defineProperty(this, "overlay", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: overlay
			});
			Object.defineProperty(this, "visibleRasterBake", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: visibleRasterBake
			});
			Object.defineProperty(this, "visibleRasterBakeStatus", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: visibleRasterBakeStatus
			});
			Object.defineProperty(this, "configuration", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: configuration
			});
			Object.defineProperty(this, "session", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		get isActive() {
			return this.session !== null;
		}
		getSession() {
			this.assertActive("read the Crop session");
			return this.session ? cloneSessionState$1(this.session.state) : null;
		}
		subscribe(listener) {
			this.assertActive("subscribe to Crop status");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Crop status listener must be a function.");
			this.listeners.add(listener);
			return createDisposable(() => {
				this.listeners.delete(listener);
			});
		}
		enter(options = {}) {
			var _a, _b, _c, _d;
			this.assertActive("enter Crop");
			if (this.session) throw new CropSessionError("Crop is already active.");
			if (!this.host.isImageLoaded()) throw new CropSessionError("Crop requires a loaded image.");
			if (!isRecord$2(options)) throw new CropValidationError("Crop enter options must be an object.");
			const allowedKeys = /* @__PURE__ */ new Set([
				"rect",
				"aspectRatio",
				"rotationDegrees",
				"overlayPolicy"
			]);
			if (Object.keys(options).some((key) => !allowedKeys.has(key))) throw new CropValidationError("Crop enter options contain unknown keys.");
			const baseImage = this.requireBaseImage();
			const widthPx = Number(baseImage.width);
			const heightPx = Number(baseImage.height);
			if (!Number.isSafeInteger(widthPx) || !Number.isSafeInteger(heightPx) || widthPx <= 0 || heightPx <= 0) throw new CropValidationError("Base Image dimensions are invalid for Crop.");
			if (this.configuration.minimumWidthPx > widthPx || this.configuration.minimumHeightPx > heightPx) throw new CropValidationError("Crop minimum dimensions exceed the Base Image.");
			const limits = {
				widthPx,
				heightPx,
				minimumWidthPx: this.configuration.minimumWidthPx,
				minimumHeightPx: this.configuration.minimumHeightPx
			};
			const padding = Math.min(this.configuration.paddingPx, Math.floor((widthPx - this.configuration.minimumWidthPx) / 2), Math.floor((heightPx - this.configuration.minimumHeightPx) / 2));
			const aspectRatio = normalizeCropAspectRatio(options.aspectRatio);
			const rotationDegrees = normalizeCropRotation((_a = options.rotationDegrees) !== null && _a !== void 0 ? _a : 0);
			if (!this.configuration.rotatable && rotationDegrees !== 0) throw new CropValidationError("Crop rectangle rotation is disabled.");
			let rect = normalizeCropRect((_b = options.rect) !== null && _b !== void 0 ? _b : {
				leftPx: padding,
				topPx: padding,
				widthPx: widthPx - padding * 2,
				heightPx: heightPx - padding * 2
			}, limits);
			if (aspectRatio !== null) rect = normalizeCropRect(fitCropRectToAspectRatio(rect, aspectRatio, {
				widthPx,
				heightPx
			}), limits);
			rect = constrainCropRectToRotation(rect, rotationDegrees, limits);
			const overlayPolicy = normalizeCropOverlayPolicy(options.overlayPolicy);
			const preview = this.createPreview(baseImage, rect, rotationDegrees);
			const canvas = this.host.requireCanvas("enter Crop");
			markSessionObject(preview, "cropRect");
			placeSessionObject(canvas, preview);
			const state = Object.freeze({
				rect,
				aspectRatio,
				rotationDegrees,
				sourceRevision: this.host.getGeometryRevision(),
				sourceWidthPx: widthPx,
				sourceHeightPx: heightPx,
				overlayPolicy
			});
			this.session = {
				state,
				preview,
				previewInteraction: null,
				previewVisibility: null,
				candidates: EMPTY_CANDIDATES,
				selectionIds: (_d = (_c = this.overlay) === null || _c === void 0 ? void 0 : _c.getSelection().ids) !== null && _d !== void 0 ? _d : Object.freeze([]),
				synchronizingPreview: false
			};
			this.session.previewInteraction = this.bindPreviewInteraction(this.session);
			this.refreshPreview(this.session);
			canvas.setActiveObject(preview);
			this.host.requestRender();
			this.emitStatus();
		}
		updateRect(value) {
			const session = this.requireSession("update the Crop rect");
			this.assertSourceCurrent(session);
			const limits = this.limits(session);
			let rect = normalizeCropRect(value, limits);
			if (session.state.aspectRatio !== null) rect = normalizeCropRect(fitCropRectToAspectRatio(rect, session.state.aspectRatio, {
				widthPx: session.state.sourceWidthPx,
				heightPx: session.state.sourceHeightPx
			}), limits);
			rect = constrainCropRectToRotation(rect, session.state.rotationDegrees, limits);
			session.state = Object.freeze({
				...session.state,
				rect
			});
			this.refreshPreview(session);
			this.emitStatus();
		}
		setAspectRatio(value) {
			const session = this.requireSession("set the Crop aspect ratio");
			this.assertSourceCurrent(session);
			const aspectRatio = normalizeCropAspectRatio(value);
			let rect = session.state.rect;
			if (aspectRatio !== null) rect = normalizeCropRect(fitCropRectToAspectRatio(rect, aspectRatio, {
				widthPx: session.state.sourceWidthPx,
				heightPx: session.state.sourceHeightPx
			}), this.limits(session));
			rect = constrainCropRectToRotation(rect, session.state.rotationDegrees, this.limits(session));
			session.state = Object.freeze({
				...session.state,
				rect,
				aspectRatio
			});
			this.refreshPreview(session);
			this.emitStatus();
		}
		setRotation(value) {
			const session = this.requireSession("set the Crop rotation");
			this.assertSourceCurrent(session);
			const rotationDegrees = normalizeCropRotation(value);
			if (!this.configuration.rotatable && rotationDegrees !== 0) throw new CropValidationError("Crop rectangle rotation is disabled.");
			const rect = constrainCropRectToRotation(session.state.rect, rotationDegrees, this.limits(session));
			session.state = Object.freeze({
				...session.state,
				rect,
				rotationDegrees
			});
			this.refreshPreview(session);
			this.emitStatus();
		}
		cancel() {
			this.assertActive("cancel Crop");
			if (!this.session) return;
			this.closeSession(true);
		}
		async apply(options) {
			var _a, _b;
			const session = this.requireSession("apply Crop");
			this.assertSourceCurrent(session);
			const normalizedOptions = normalizeCropApplyOptions(options, (_b = (_a = this.host.getImageInfo()) === null || _a === void 0 ? void 0 : _a.mimeType) !== null && _b !== void 0 ? _b : null);
			const rect = session.state.rect;
			const candidates = findCropOverlayCandidates(this.overlay, session.preview, session.state.overlayPolicy);
			const state = session.state;
			const selectionIds = session.selectionIds;
			this.closeSession(true);
			const mutationId = `${cropOperationIds.apply}:${++this.mutationSequence}`;
			const resources = {
				replacement: null,
				replacedSource: null
			};
			let committed = false;
			try {
				await this.geometry.run({
					id: mutationId,
					kind: "crop",
					operationId: cropOperationIds.apply,
					sourceRect: {
						left: rect.leftPx,
						top: rect.topPx,
						width: rect.widthPx,
						height: rect.heightPx
					},
					targetSize: {
						width: rect.widthPx,
						height: rect.heightPx
					},
					metadata: Object.freeze({
						sourceRevision: state.sourceRevision,
						rotationDegrees: state.rotationDegrees,
						overlayPolicy: state.overlayPolicy.apply,
						bakeVisibleFilters: normalizedOptions.bakeVisibleFilters
					}),
					mutateBase: async ({ transaction, signal }) => {
						var _a;
						if (normalizedOptions.bakeVisibleFilters && this.visibleRasterBakeStatus === "incompatible") throw new CropIntegrationError("The installed visible-raster bake provider is incompatible.");
						if (normalizedOptions.bakeVisibleFilters && ((_a = this.visibleRasterBake) === null || _a === void 0 ? void 0 : _a.hasVisibleState())) await this.visibleRasterBake.bakeIntoBase(transaction);
						this.assertSourceDimensions(state);
						const source = this.requireBaseImage();
						const rendered = await renderCropImage(this.host, source, rect, state.rotationDegrees, normalizedOptions, signal);
						resources.replacement = rendered.image;
						resources.replacedSource = source;
						this.raster.replaceBaseImage(transaction, rendered.image, {
							baseScale: this.host.getBaseImageScale(),
							mimeType: rendered.mimeType
						});
						await applyCropOverlayPolicy(this.overlay, this.host.requireCanvas("apply Crop overlay policy"), transaction, state.overlayPolicy, candidates, mutationId);
						if (this.overlay) this.overlay.select(selectionIds.filter((id) => {
							var _a;
							return ((_a = this.overlay) === null || _a === void 0 ? void 0 : _a.getByPersistentId(id)) !== null;
						}));
						this.validateBaseImage(rendered.image, rect);
					}
				});
				committed = true;
			} finally {
				if (resources.replacedSource && resources.replacedSource !== this.host.getBaseImage()) resources.replacedSource.dispose();
				if (!committed && resources.replacement && this.host.getBaseImage() !== resources.replacement) resources.replacement.dispose();
			}
		}
		ownsPreview(object) {
			var _a;
			return ((_a = this.session) === null || _a === void 0 ? void 0 : _a.preview) === object;
		}
		closeForImage() {
			if (this.session) this.closeSession(false);
		}
		dispose() {
			if (this.disposed) return;
			if (this.session) this.closeSession(false);
			this.listeners.clear();
			this.disposed = true;
		}
		createPreview(baseImage, rect, rotationDegrees) {
			const preview = new this.host.fabric.Rect({
				width: rect.widthPx,
				height: rect.heightPx,
				originX: "center",
				originY: "center",
				fill: "rgba(0, 170, 255, 0.08)",
				stroke: "#00aaff",
				strokeWidth: 1,
				strokeDashArray: [6, 4],
				strokeUniform: true,
				selectable: true,
				evented: true,
				hasControls: true,
				lockRotation: !this.configuration.rotatable,
				lockScalingFlip: true,
				lockSkewingX: true,
				lockSkewingY: true,
				transparentCorners: false,
				cornerColor: "#ffffff",
				cornerStrokeColor: "#00aaff",
				borderColor: "#00aaff",
				cornerSize: 12,
				touchCornerSize: 24,
				hoverCursor: "move",
				excludeFromExport: true
			});
			preview.setControlVisible("mtr", this.configuration.rotatable);
			this.applyPreviewPresentation(baseImage, preview, rect, rotationDegrees);
			return preview;
		}
		applyPreviewPresentation(baseImage, preview, rect, rotationDegrees) {
			var _a;
			const matrix = baseImage.calcTransformMatrix();
			const offsetX = rect.leftPx + rect.widthPx / 2 - Number(baseImage.width) / 2;
			const offsetY = rect.topPx + rect.heightPx / 2 - Number(baseImage.height) / 2;
			preview.set({
				left: matrix[0] * offsetX + matrix[2] * offsetY + matrix[4],
				top: matrix[1] * offsetX + matrix[3] * offsetY + matrix[5],
				width: rect.widthPx,
				height: rect.heightPx,
				scaleX: baseImage.scaleX,
				scaleY: baseImage.scaleY,
				angle: (Number(baseImage.angle) || 0) + rotationDegrees,
				skewX: baseImage.skewX,
				skewY: baseImage.skewY,
				flipX: baseImage.flipX,
				flipY: baseImage.flipY
			});
			const freeAspectRatio = ((_a = this.session) === null || _a === void 0 ? void 0 : _a.state.aspectRatio) === null;
			preview.setControlsVisibility({
				ml: freeAspectRatio,
				mt: freeAspectRatio,
				mr: freeAspectRatio,
				mb: freeAspectRatio,
				mtr: this.configuration.rotatable
			});
			preview.setCoords();
		}
		bindPreviewInteraction(session) {
			const synchronizeLive = () => this.synchronizePreview(session, false);
			const synchronizeFinal = () => this.synchronizePreview(session, true);
			const stopMoving = session.preview.on("moving", synchronizeLive);
			const stopScaling = session.preview.on("scaling", synchronizeLive);
			const stopRotating = session.preview.on("rotating", synchronizeLive);
			const stopModified = session.preview.on("modified", synchronizeFinal);
			return createDisposable(() => {
				stopModified();
				stopRotating();
				stopScaling();
				stopMoving();
			});
		}
		synchronizePreview(session, finalize) {
			if (this.session !== session || session.synchronizingPreview) return;
			session.synchronizingPreview = true;
			try {
				const value = this.readPreviewState(session);
				const changed = !cropRectsMatch(value.rect, session.state.rect) || !cropRotationsMatch(value.rotationDegrees, session.state.rotationDegrees);
				if (changed) session.state = Object.freeze({
					...session.state,
					...value
				});
				if (finalize) this.refreshPreview(session);
				else this.host.requestRender();
				if (changed) this.emitStatus();
			} catch (error) {
				this.host.reportWarning(error, "Crop could not synchronize its interactive preview.");
				this.refreshPreview(session);
			} finally {
				session.synchronizingPreview = false;
			}
		}
		readPreviewState(session) {
			const baseImage = this.requireBaseImage();
			const relativeMatrix = this.host.fabric.util.multiplyTransformMatrices(this.host.fabric.util.invertTransform(baseImage.calcTransformMatrix()), session.preview.calcTransformMatrix());
			const scaleX = Math.hypot(relativeMatrix[0], relativeMatrix[1]);
			const determinant = relativeMatrix[0] * relativeMatrix[3] - relativeMatrix[1] * relativeMatrix[2];
			const scaleY = scaleX > 0 ? Math.abs(determinant / scaleX) : 0;
			const width = Number(session.preview.width) * scaleX;
			const height = Number(session.preview.height) * scaleY;
			const centerX = relativeMatrix[4] + session.state.sourceWidthPx / 2;
			const centerY = relativeMatrix[5] + session.state.sourceHeightPx / 2;
			const rotationDegrees = normalizeCropRotation(Math.atan2(relativeMatrix[1], relativeMatrix[0]) * 180 / Math.PI);
			if (![
				centerX,
				centerY,
				width,
				height,
				rotationDegrees
			].every(Number.isFinite)) throw new CropValidationError("Interactive Crop geometry is invalid.");
			const rect = this.constrainPreviewRect(session, {
				leftPx: centerX - width / 2,
				topPx: centerY - height / 2,
				widthPx: width,
				heightPx: height
			}, rotationDegrees);
			return Object.freeze({
				rect,
				rotationDegrees
			});
		}
		constrainPreviewRect(session, value, rotationDegrees) {
			const limits = this.limits(session);
			const width = clamp(Math.abs(value.widthPx), limits.minimumWidthPx, limits.widthPx);
			const height = clamp(Math.abs(value.heightPx), limits.minimumHeightPx, limits.heightPx);
			const centerX = value.leftPx + value.widthPx / 2;
			const centerY = value.topPx + value.heightPx / 2;
			let rect = normalizeCropRect({
				leftPx: clamp(centerX - width / 2, 0, limits.widthPx - width),
				topPx: clamp(centerY - height / 2, 0, limits.heightPx - height),
				widthPx: width,
				heightPx: height
			}, limits);
			if (session.state.aspectRatio !== null) rect = normalizeCropRect(fitCropRectToAspectRatio(rect, session.state.aspectRatio, {
				widthPx: session.state.sourceWidthPx,
				heightPx: session.state.sourceHeightPx
			}), limits);
			return constrainCropRectToRotation(rect, rotationDegrees, limits);
		}
		refreshPreview(session) {
			const baseImage = this.requireBaseImage();
			this.applyPreviewPresentation(baseImage, session.preview, session.state.rect, session.state.rotationDegrees);
			const canvas = this.host.requireCanvas("refresh Crop preview");
			placeSessionObject(canvas, session.preview);
			if (session.previewVisibility) observePromise(Promise.resolve(session.previewVisibility.dispose()), (error) => {
				this.host.reportWarning(error, "Crop preview visibility cleanup failed.");
			});
			session.previewVisibility = null;
			session.candidates = findCropOverlayCandidates(this.overlay, session.preview, session.state.overlayPolicy);
			if (this.overlay && session.state.overlayPolicy.preview === "hide-participating" && session.candidates.intersectingIds.length > 0) session.previewVisibility = this.overlay.hideForPreview(session.candidates.intersectingIds);
			this.host.requestRender();
		}
		closeSession(restoreSelection) {
			const session = this.session;
			if (!session) return;
			this.session = null;
			if (session.previewInteraction) {
				try {
					observePromise(Promise.resolve(session.previewInteraction.dispose()), (error) => {
						this.host.reportWarning(error, "Crop preview interaction cleanup failed.");
					});
				} catch (error) {
					this.host.reportWarning(error, "Crop preview interaction cleanup failed.");
				}
				session.previewInteraction = null;
			}
			if (session.previewVisibility) observePromise(Promise.resolve(session.previewVisibility.dispose()), (error) => {
				this.host.reportWarning(error, "Crop preview visibility cleanup failed.");
			});
			const canvas = this.host.getCanvas();
			if (canvas === null || canvas === void 0 ? void 0 : canvas.getActiveObjects().includes(session.preview)) canvas.discardActiveObject();
			if (canvas === null || canvas === void 0 ? void 0 : canvas.getObjects().includes(session.preview)) canvas.remove(session.preview);
			session.preview.dispose();
			if (restoreSelection && this.overlay) try {
				const liveIds = session.selectionIds.filter((id) => {
					var _a;
					return ((_a = this.overlay) === null || _a === void 0 ? void 0 : _a.getByPersistentId(id)) !== null;
				});
				this.overlay.select(liveIds);
			} catch (error) {
				this.host.reportWarning(error, "Crop could not restore the Overlay selection.");
			}
			this.host.requestRender();
			this.emitStatus();
		}
		requireSession(operation) {
			this.assertActive(operation);
			if (!this.session) throw new CropSessionError(`Cannot ${operation} without an active Crop.`);
			return this.session;
		}
		requireBaseImage() {
			const baseImage = this.host.getBaseImage();
			if (!baseImage) throw new CropSessionError("Crop requires a loaded image.");
			return baseImage;
		}
		assertSourceCurrent(session) {
			if (!this.host.isImageLoaded() || this.host.getGeometryRevision() !== session.state.sourceRevision) throw new CropSessionError("Crop source revision is stale.");
			this.assertSourceDimensions(session.state);
		}
		assertSourceDimensions(state) {
			const baseImage = this.requireBaseImage();
			if (Number(baseImage.width) !== state.sourceWidthPx || Number(baseImage.height) !== state.sourceHeightPx) throw new CropSessionError("Crop source dimensions changed during the session.");
		}
		limits(session) {
			return {
				widthPx: session.state.sourceWidthPx,
				heightPx: session.state.sourceHeightPx,
				minimumWidthPx: this.configuration.minimumWidthPx,
				minimumHeightPx: this.configuration.minimumHeightPx
			};
		}
		validateBaseImage(image, rect) {
			const canvas = this.host.requireCanvas("validate Crop");
			const baseImages = canvas.getObjects().filter((object) => object.editorObjectKind === "baseImage");
			if (this.host.getBaseImage() !== image || baseImages.length !== 1 || baseImages[0] !== image || canvas.getObjects()[0] !== image || image.width !== rect.widthPx || image.height !== rect.heightPx || image.selectable !== false || image.evented !== false) throw new CropValidationError("Crop violated the Base Image invariant.");
		}
		status() {
			return Object.freeze({
				isActive: this.isActive,
				session: this.session ? cloneSessionState$1(this.session.state) : null
			});
		}
		emitStatus() {
			if (this.disposed || this.listeners.size === 0) return;
			const status = this.status();
			for (const listener of [...this.listeners]) try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "A Crop status listener failed.");
			}
		}
		assertActive(operation) {
			if (this.disposed || this.host.isDisposed()) throw new CropSessionError(`Cannot ${operation} after Crop disposal.`);
		}
	};

// dist/esm/plugins/crop/index.js
	const CROP_TOOL_ID = "plugin:crop";
	const cropPreviewDomains = [
		"base-image",
		"overlay",
		"selection",
		"state"
	];
	const cropMutationDomains = [
		"document",
		"base-image",
		"geometry",
		"raster",
		"overlay",
		"selection",
		"state"
	];
	const cropPluginRef = definePluginRef("plugin:crop", "1.0.0");
	function cropPlugin(options = {}) {
		const configuration = resolveCropConfiguration(options);
		let controller = null;
		return definePlugin({
			ref: cropPluginRef,
			manifest: {
				id: cropPluginRef.id,
				version: "1.0.0",
				apiVersion: cropPluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: CORE_STATUS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: IMAGE_RESOURCE_POLICY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RASTER_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: GEOMETRY_MUTATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				optional: [{
					token: OVERLAY_CAPABILITY,
					range: "^1.0.0"
				}, {
					token: VISIBLE_RASTER_BAKE_CAPABILITY,
					range: "^1.0.0"
				}],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"core:raster-mutation",
					"core:geometry-participant"
				]
			},
			setupMode: "sync",
			setup(context) {
				const status = context.capabilities.require(CORE_STATUS_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const resourcePolicy = context.capabilities.require(IMAGE_RESOURCE_POLICY_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const raster = context.capabilities.require(RASTER_MUTATION_CAPABILITY);
				const snapshots = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const geometry = context.capabilities.require(GEOMETRY_MUTATION_CAPABILITY);
				const overlay = context.capabilities.optional(OVERLAY_CAPABILITY);
				const visibleRasterBake = context.capabilities.optional(VISIBLE_RASTER_BAKE_CAPABILITY);
				controller = new CropController(Object.freeze({
					...status,
					...diagnostics,
					...fabricRuntime,
					...canvas,
					...baseImage,
					...resourcePolicy,
					...render
				}), geometry, raster, overlay, visibleRasterBake, context.capabilities.getOptionalStatus(VISIBLE_RASTER_BAKE_CAPABILITY), configuration);
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(cropPluginRef.id);
					return controller;
				};
				for (const operationId of [
					cropOperationIds.enter,
					cropOperationIds.updateRect,
					cropOperationIds.setAspectRatio,
					cropOperationIds.setRotation,
					cropOperationIds.cancel
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: cropPreviewDomains,
					reentrancy: "queue"
				}));
				context.disposables.add(context.operations.register({
					id: cropOperationIds.apply,
					mode: "mutation",
					conflictDomains: cropMutationDomains,
					reentrancy: "queue"
				}));
				context.disposables.add(context.tools.register({
					id: CROP_TOOL_ID,
					enter: () => void 0,
					exit: () => {
						if (controller === null || controller === void 0 ? void 0 : controller.isActive) controller.cancel();
					},
					canRunOperation: (operationId) => operationId.startsWith("crop:") || operationId === mosaicOperationIds.enter || operationId === coreOperationIds.loadImage || operationId === coreOperationIds.commitLoadImage || operationId === coreOperationIds.loadState || operationId === coreOperationIds.export
				}));
				context.disposables.add(snapshots.registerTransientObject(cropPluginRef.id, (object) => {
					var _a;
					return (_a = controller === null || controller === void 0 ? void 0 : controller.ownsPreview(object)) !== null && _a !== void 0 ? _a : false;
				}));
				const runPreviewOperation = (operationId, value, task) => context.operations.run(operationId, value, (args) => task(requireController(), args));
				return Object.freeze({
					get isActive() {
						return requireController().isActive;
					},
					enter: (enterOptions) => runPreviewOperation(cropOperationIds.enter, enterOptions !== null && enterOptions !== void 0 ? enterOptions : {}, async (crop, value) => {
						if (crop.isActive) {
							crop.enter(value);
							return;
						}
						await context.tools.enter(CROP_TOOL_ID);
						try {
							crop.enter(value);
						} catch (error) {
							await context.tools.exit("operation");
							throw error;
						}
					}),
					updateRect: (rect) => runPreviewOperation(cropOperationIds.updateRect, rect, (crop, value) => crop.updateRect(value)),
					setAspectRatio: (ratio) => runPreviewOperation(cropOperationIds.setAspectRatio, ratio, (crop, value) => crop.setAspectRatio(value)),
					setRotation: (degrees) => runPreviewOperation(cropOperationIds.setRotation, degrees, (crop, value) => crop.setRotation(value)),
					apply: async (applyOptions) => {
						try {
							await requireController().apply(applyOptions);
						} finally {
							if (context.tools.getActiveToolId() === CROP_TOOL_ID) await context.tools.exit("operation");
						}
					},
					cancel: () => runPreviewOperation(cropOperationIds.cancel, void 0, async (crop) => {
						crop.cancel();
						if (context.tools.getActiveToolId() === CROP_TOOL_ID) await context.tools.exit("requested");
					}),
					getSession: () => requireController().getSession(),
					subscribe: (listener) => requireController().subscribe(listener)
				});
			},
			onImageCleared(context) {
				if (context.tools.getActiveToolId() === CROP_TOOL_ID) return context.tools.exit("operation");
				controller === null || controller === void 0 || controller.closeForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/mosaic/mosaic-brush.js
	function isInsideCircle(x, y, centerX, centerY, radiusSquared) {
		const deltaX = x - centerX;
		const deltaY = y - centerY;
		return deltaX * deltaX + deltaY * deltaY <= radiusSquared;
	}
	function pixelOffset(width, x, y) {
		return (y * width + x) * 4;
	}
	function getCircularDirtyRectangle(options) {
		const { widthPx, heightPx, centerXPx, centerYPx, radiusPx } = options;
		if (!Number.isSafeInteger(widthPx) || !Number.isSafeInteger(heightPx) || widthPx <= 0 || heightPx <= 0 || !Number.isFinite(centerXPx) || !Number.isFinite(centerYPx) || !Number.isFinite(radiusPx) || radiusPx <= 0) return null;
		const leftPx = Math.max(0, Math.floor(centerXPx - radiusPx));
		const rightPx = Math.min(widthPx - 1, Math.ceil(centerXPx + radiusPx));
		const topPx = Math.max(0, Math.floor(centerYPx - radiusPx));
		const bottomPx = Math.min(heightPx - 1, Math.ceil(centerYPx + radiusPx));
		if (leftPx > rightPx || topPx > bottomPx) return null;
		return Object.freeze({
			leftPx,
			topPx,
			widthPx: rightPx - leftPx + 1,
			heightPx: bottomPx - topPx + 1
		});
	}
	function mergeDirtyRectangles(current, next) {
		if (!next) return current ? Object.freeze({ ...current }) : null;
		if (!current) return Object.freeze({ ...next });
		const leftPx = Math.min(current.leftPx, next.leftPx);
		const topPx = Math.min(current.topPx, next.topPx);
		const rightPx = Math.max(current.leftPx + current.widthPx, next.leftPx + next.widthPx);
		const bottomPx = Math.max(current.topPx + current.heightPx, next.topPx + next.heightPx);
		return Object.freeze({
			leftPx,
			topPx,
			widthPx: rightPx - leftPx,
			heightPx: bottomPx - topPx
		});
	}
	function interpolateMosaicPoints(start, end, radiusPx) {
		const deltaX = end.xPx - start.xPx;
		const deltaY = end.yPx - start.yPx;
		const distance = Math.hypot(deltaX, deltaY);
		if (distance === 0) return Object.freeze([]);
		const spacing = Math.max(1, radiusPx / 2);
		const steps = Math.max(1, Math.ceil(distance / spacing));
		return Object.freeze(Array.from({ length: steps }, (_, index) => {
			const progress = (index + 1) / steps;
			return Object.freeze({
				xPx: start.xPx + deltaX * progress,
				yPx: start.yPx + deltaY * progress
			});
		}));
	}
	function applyCircularMosaic(imageData, point) {
		var _a, _b, _c, _d;
		const dirty = getCircularDirtyRectangle({
			widthPx: imageData.width,
			heightPx: imageData.height,
			centerXPx: point.xPx,
			centerYPx: point.yPx,
			radiusPx: point.radiusPx
		});
		if (!dirty) return null;
		const blockSize = Math.max(1, Math.floor(point.blockSizePx));
		const rightPx = dirty.leftPx + dirty.widthPx - 1;
		const bottomPx = dirty.topPx + dirty.heightPx - 1;
		const radiusSquared = point.radiusPx * point.radiusPx;
		let changed = false;
		for (let blockTop = dirty.topPx; blockTop <= bottomPx; blockTop += blockSize) for (let blockLeft = dirty.leftPx; blockLeft <= rightPx; blockLeft += blockSize) {
			const blockRight = Math.min(rightPx, blockLeft + blockSize - 1);
			const blockBottom = Math.min(bottomPx, blockTop + blockSize - 1);
			let sampleOffset = -1;
			for (let y = blockTop; y <= blockBottom && sampleOffset < 0; y += 1) for (let x = blockLeft; x <= blockRight; x += 1) {
				if (!isInsideCircle(x, y, point.xPx, point.yPx, radiusSquared)) continue;
				sampleOffset = pixelOffset(imageData.width, x, y);
				break;
			}
			if (sampleOffset < 0) continue;
			const red = (_a = imageData.data[sampleOffset]) !== null && _a !== void 0 ? _a : 0;
			const green = (_b = imageData.data[sampleOffset + 1]) !== null && _b !== void 0 ? _b : 0;
			const blue = (_c = imageData.data[sampleOffset + 2]) !== null && _c !== void 0 ? _c : 0;
			const alpha = (_d = imageData.data[sampleOffset + 3]) !== null && _d !== void 0 ? _d : 0;
			for (let y = blockTop; y <= blockBottom; y += 1) for (let x = blockLeft; x <= blockRight; x += 1) {
				if (!isInsideCircle(x, y, point.xPx, point.yPx, radiusSquared)) continue;
				const offset = pixelOffset(imageData.width, x, y);
				imageData.data[offset] = red;
				imageData.data[offset + 1] = green;
				imageData.data[offset + 2] = blue;
				imageData.data[offset + 3] = alpha;
				changed = true;
			}
		}
		return changed ? dirty : null;
	}

// dist/esm/plugins/mosaic/mosaic-errors.js
	var MosaicError = class extends Error {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "MosaicError"
			});
		}
	};
	var MosaicSessionError = class extends MosaicError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "MosaicSessionError"
			});
		}
	};
	var MosaicValidationError = class extends MosaicError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "MosaicValidationError"
			});
		}
	};
	var MosaicIntegrationError = class extends MosaicError {
		constructor() {
			super(...arguments);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "MosaicIntegrationError"
			});
		}
	};

// dist/esm/plugins/mosaic/mosaic-raster-cache.js
	function writeMosaicDirtyRegion(context, imageData, dirty) {
		context.putImageData(imageData, 0, 0, dirty.leftPx, dirty.topPx, dirty.widthPx, dirty.heightPx);
	}
	function copyMosaicImagePresentation(source, target, transient) {
		target.set({
			left: source.left,
			top: source.top,
			originX: source.originX,
			originY: source.originY,
			scaleX: source.scaleX,
			scaleY: source.scaleY,
			angle: source.angle,
			skewX: source.skewX,
			skewY: source.skewY,
			flipX: source.flipX,
			flipY: source.flipY,
			opacity: source.opacity,
			visible: source.visible,
			selectable: transient ? false : source.selectable,
			evented: transient ? false : source.evented,
			hasControls: transient ? false : source.hasControls,
			hoverCursor: source.hoverCursor,
			excludeFromExport: transient ? true : source.excludeFromExport,
			backgroundColor: source.backgroundColor,
			objectCaching: transient ? false : source.objectCaching
		});
		target.setCoords();
	}
	function createMosaicRasterCache(source) {
		var _a;
		const widthPx = Number(source.width);
		const heightPx = Number(source.height);
		if (!Number.isSafeInteger(widthPx) || !Number.isSafeInteger(heightPx) || widthPx <= 0 || heightPx <= 0) throw new MosaicValidationError("Mosaic source dimensions are invalid.");
		const element = source.getElement();
		const ownerDocument = (_a = element.ownerDocument) !== null && _a !== void 0 ? _a : globalThis.document;
		if (!ownerDocument) throw new MosaicValidationError("Mosaic rendering document is unavailable.");
		const surface = ownerDocument.createElement("canvas");
		surface.width = widthPx;
		surface.height = heightPx;
		const context = surface.getContext("2d", { willReadFrequently: true });
		if (!context) {
			surface.width = surface.height = 0;
			throw new MosaicValidationError("Mosaic rendering context is unavailable.");
		}
		context.drawImage(element, 0, 0, widthPx, heightPx);
		let imageData;
		try {
			imageData = context.getImageData(0, 0, widthPx, heightPx);
		} catch {
			surface.width = surface.height = 0;
			throw new MosaicValidationError("Mosaic source pixels could not be read.");
		}
		return Object.freeze({
			surface,
			context,
			imageData,
			widthPx,
			heightPx
		});
	}
	function createMosaicPreviewImage(fabric, source, cache) {
		const preview = new fabric.FabricImage(cache.surface, {
			selectable: false,
			evented: false,
			hasControls: false,
			excludeFromExport: true,
			objectCaching: false
		});
		copyMosaicImagePresentation(source, preview, true);
		return preview;
	}
	function disposeMosaicRasterCache(cache) {
		if (!cache) return;
		cache.surface.width = 0;
		cache.surface.height = 0;
	}

// dist/esm/plugins/mosaic/mosaic-renderer.js
	function isRecord$1(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function normalizeMosaicCommitOptions(value, configuration, sourceMimeType) {
		var _a, _b;
		if (value !== void 0 && !isRecord$1(value)) throw new MosaicValidationError("Mosaic commit options must be an object.");
		const record = value !== null && value !== void 0 ? value : {};
		const allowedKeys = /* @__PURE__ */ new Set([
			"format",
			"quality",
			"bakeVisibleFilters"
		]);
		if (Object.keys(record).some((key) => !allowedKeys.has(key))) throw new MosaicValidationError("Mosaic commit options contain unknown keys.");
		const requestedFormat = (_a = record.format) !== null && _a !== void 0 ? _a : configuration.format;
		if (requestedFormat !== "source" && requestedFormat !== "png" && requestedFormat !== "jpeg" && requestedFormat !== "webp") throw new MosaicValidationError("Mosaic output format is invalid.");
		const format = requestedFormat === "source" ? sourceMimeType === "image/jpeg" ? "jpeg" : sourceMimeType === "image/webp" ? "webp" : "png" : requestedFormat;
		const quality = (_b = record.quality) !== null && _b !== void 0 ? _b : configuration.quality;
		if (typeof quality !== "number" || !Number.isFinite(quality) || quality < 0 || quality > 1) throw new MosaicValidationError("Mosaic output quality must be within [0, 1].");
		if (record.bakeVisibleFilters !== void 0 && typeof record.bakeVisibleFilters !== "boolean") throw new MosaicValidationError("bakeVisibleFilters must be a boolean.");
		return Object.freeze({
			format,
			allowFormatFallback: requestedFormat === "source",
			...format === "png" ? {} : { quality },
			mimeType: format === "jpeg" ? "image/jpeg" : `image/${format}`,
			bakeVisibleFilters: record.bakeVisibleFilters !== false
		});
	}
	async function decodeMosaicImage(fabric, dataUrl, timeoutMs, signal) {
		var _a;
		const controller = new AbortController();
		const abort = () => controller.abort(signal.reason);
		signal.addEventListener("abort", abort, { once: true });
		if (signal.aborted) abort();
		const timeout = setTimeout(() => controller.abort(new MosaicValidationError("Mosaic decode timed out.")), timeoutMs);
		try {
			return await settleAbortable(fabric.FabricImage.fromURL(dataUrl, {
				crossOrigin: "anonymous",
				signal: controller.signal
			}), controller.signal, (lateImage) => lateImage.dispose());
		} catch (error) {
			if (controller.signal.aborted) throw (_a = controller.signal.reason) !== null && _a !== void 0 ? _a : error;
			throw new MosaicValidationError("Mosaic decode failed.");
		} finally {
			clearTimeout(timeout);
			signal.removeEventListener("abort", abort);
		}
	}
	async function renderMosaicImage(host, source, cache, options, signal) {
		var _a;
		const policy = host.getImageResourcePolicy();
		const pixelBudget = Math.min(policy.maxInputPixels, policy.maxExportPixels);
		if (cache.widthPx > policy.maxExportDimension || cache.heightPx > policy.maxExportDimension || !isPixelAreaWithinBudget(cache.widthPx, cache.heightPx, pixelBudget)) throw new MosaicValidationError("Mosaic dimensions exceed the Core resource policy.");
		let dataUrl;
		try {
			cache.context.putImageData(cache.imageData, 0, 0);
			if (signal.aborted) throw signal.reason;
			dataUrl = cache.surface.toDataURL(options.mimeType, options.quality);
		} catch (error) {
			if (signal.aborted) throw (_a = signal.reason) !== null && _a !== void 0 ? _a : error;
			if (hasErrorName(error, "SecurityError")) throw new MosaicValidationError("Mosaic pixels cannot be exported because canvas access is blocked.");
			throw error;
		}
		const output = inspectRasterOutput(dataUrl, options.allowFormatFallback ? void 0 : options.mimeType);
		if (output.bytes > policy.maxInputBytes) throw new MosaicValidationError("Mosaic output exceeds the Core input budget.");
		const image = await decodeMosaicImage(host.fabric, dataUrl, policy.imageLoadTimeoutMs, signal);
		try {
			if (image.width !== cache.widthPx || image.height !== cache.heightPx) throw new MosaicValidationError("Mosaic dimensions changed during decode.");
			copyMosaicImagePresentation(source, image, false);
			image.set({
				selectable: false,
				evented: false,
				hasControls: false
			});
			image.setCoords();
			return Object.freeze({
				image,
				mimeType: output.mimeType
			});
		} catch (error) {
			image.dispose();
			throw error;
		}
	}

// dist/esm/plugins/mosaic/mosaic-controller.js
	const DEFAULT_CONFIGURATION = Object.freeze({
		brushSizePx: 24,
		pixelBlockSizePx: 8,
		format: "source",
		quality: .92,
		maxPointCount: 4096,
		preview: Object.freeze({
			stroke: "#333333",
			strokeWidth: 1,
			strokeDashArray: Object.freeze([4, 4]),
			fill: "rgba(0,0,0,0)"
		})
	});
	const MAX_INTERPOLATED_POINT_COUNT = 25e4;
	function isRecord(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function normalizePreviewStyle(current, value) {
		var _a, _b;
		if (value === void 0) return current;
		if (!isRecord(value)) throw new MosaicValidationError("Mosaic preview configuration must be an object.");
		const allowedKeys = /* @__PURE__ */ new Set([
			"stroke",
			"strokeWidth",
			"strokeDashArray",
			"fill"
		]);
		if (Object.keys(value).some((key) => !allowedKeys.has(key))) throw new MosaicValidationError("Mosaic preview configuration contains unknown keys.");
		const stroke = value.stroke === void 0 ? current.stroke : value.stroke;
		const strokeWidth = (_a = value.strokeWidth) !== null && _a !== void 0 ? _a : current.strokeWidth;
		const strokeDashArray = value.strokeDashArray === void 0 ? current.strokeDashArray : value.strokeDashArray;
		const fill = (_b = value.fill) !== null && _b !== void 0 ? _b : current.fill;
		if (stroke !== null && typeof stroke !== "string" || typeof stroke === "string" && stroke.length > 256) throw new MosaicValidationError("Mosaic preview stroke must be a bounded string or null.");
		if (typeof strokeWidth !== "number" || !Number.isFinite(strokeWidth) || strokeWidth < 0 || strokeWidth > 32) throw new MosaicValidationError("Mosaic preview strokeWidth must be within [0, 32].");
		if (strokeDashArray !== null && (!Array.isArray(strokeDashArray) || strokeDashArray.length > 16 || strokeDashArray.some((entry) => typeof entry !== "number" || !Number.isFinite(entry) || entry < 0))) throw new MosaicValidationError("Mosaic preview strokeDashArray must contain bounded non-negative values or be null.");
		if (typeof fill !== "string" || fill.length > 256) throw new MosaicValidationError("Mosaic preview fill must be a bounded string.");
		return Object.freeze({
			stroke,
			strokeWidth,
			strokeDashArray: strokeDashArray === null ? null : Object.freeze([...strokeDashArray]),
			fill
		});
	}
	function normalizeConfiguration(current, patch) {
		var _a, _b, _c, _d, _e;
		if (!isRecord(patch)) throw new MosaicValidationError("Mosaic configuration patch must be an object.");
		const allowedKeys = /* @__PURE__ */ new Set([
			"brushSizePx",
			"pixelBlockSizePx",
			"format",
			"quality",
			"maxPointCount",
			"preview"
		]);
		if (Object.keys(patch).some((key) => !allowedKeys.has(key))) throw new MosaicValidationError("Mosaic configuration contains unknown keys.");
		const brushSizePx = (_a = patch.brushSizePx) !== null && _a !== void 0 ? _a : current.brushSizePx;
		const pixelBlockSizePx = (_b = patch.pixelBlockSizePx) !== null && _b !== void 0 ? _b : current.pixelBlockSizePx;
		const format = (_c = patch.format) !== null && _c !== void 0 ? _c : current.format;
		const quality = (_d = patch.quality) !== null && _d !== void 0 ? _d : current.quality;
		const maxPointCount = (_e = patch.maxPointCount) !== null && _e !== void 0 ? _e : current.maxPointCount;
		const preview = normalizePreviewStyle(current.preview, patch.preview);
		if (typeof brushSizePx !== "number" || !Number.isFinite(brushSizePx) || brushSizePx < 1 || brushSizePx > 4096) throw new MosaicValidationError("Mosaic brushSizePx must be within [1, 4096].");
		if (typeof pixelBlockSizePx !== "number" || !Number.isSafeInteger(pixelBlockSizePx) || pixelBlockSizePx < 1 || pixelBlockSizePx > 1024) throw new MosaicValidationError("Mosaic pixelBlockSizePx must be within [1, 1024].");
		if (format !== "source" && format !== "png" && format !== "jpeg" && format !== "webp") throw new MosaicValidationError("Mosaic format is invalid.");
		if (typeof quality !== "number" || !Number.isFinite(quality) || quality < 0 || quality > 1) throw new MosaicValidationError("Mosaic quality must be within [0, 1].");
		if (typeof maxPointCount !== "number" || !Number.isSafeInteger(maxPointCount) || maxPointCount < 1 || maxPointCount > 1e5) throw new MosaicValidationError("Mosaic maxPointCount must be within [1, 100000].");
		return Object.freeze({
			brushSizePx,
			pixelBlockSizePx,
			format,
			quality,
			maxPointCount,
			preview
		});
	}
	function resolveMosaicConfiguration(options) {
		return normalizeConfiguration(DEFAULT_CONFIGURATION, options);
	}
	function cloneDirtyRectangle(rectangle) {
		return rectangle ? Object.freeze({ ...rectangle }) : null;
	}
	function cloneSessionState(state) {
		return Object.freeze({
			...state,
			dirtyRectangle: cloneDirtyRectangle(state.dirtyRectangle),
			configuration: Object.freeze({
				...state.configuration,
				preview: Object.freeze({
					...state.configuration.preview,
					strokeDashArray: state.configuration.preview.strokeDashArray ? Object.freeze([...state.configuration.preview.strokeDashArray]) : null
				})
			})
		});
	}
	function replayStroke(cache, stroke, configuration, replayBudget) {
		let dirty = null;
		let previous = null;
		for (const point of stroke) {
			const points = previous ? interpolateMosaicPoints(previous, point, configuration.brushSizePx / 2) : [point];
			replayBudget.count += points.length;
			if (replayBudget.count > MAX_INTERPOLATED_POINT_COUNT) throw new MosaicValidationError("Mosaic interpolation exceeds the safe processing budget.");
			for (const interpolated of points) dirty = mergeDirtyRectangles(dirty, applyCircularMosaic(cache.imageData, {
				...interpolated,
				radiusPx: configuration.brushSizePx / 2,
				blockSizePx: configuration.pixelBlockSizePx
			}));
			previous = point;
		}
		return dirty;
	}
	var MosaicController = class {
		constructor(host, geometry, raster, visibleRasterBake, visibleRasterBakeStatus, configuration) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "geometry", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: geometry
			});
			Object.defineProperty(this, "raster", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: raster
			});
			Object.defineProperty(this, "visibleRasterBake", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: visibleRasterBake
			});
			Object.defineProperty(this, "visibleRasterBakeStatus", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: visibleRasterBakeStatus
			});
			Object.defineProperty(this, "configuration", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "session", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "mutationSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.configuration = configuration;
		}
		get isActive() {
			return this.session !== null;
		}
		getConfiguration() {
			this.assertActive("read Mosaic configuration");
			return this.configuration;
		}
		configure(patch) {
			this.assertActive("configure Mosaic");
			const session = this.session;
			if (session && session.activeStrokeIndex !== null) throw new MosaicSessionError("End the active Mosaic stroke before configuring it.");
			const configuration = normalizeConfiguration(this.configuration, patch);
			const sessionConfiguration = session ? normalizeConfiguration(session.state.configuration, patch) : null;
			this.configuration = configuration;
			if (session && sessionConfiguration) {
				session.state = Object.freeze({
					...session.state,
					configuration: sessionConfiguration
				});
				this.refreshBrushPreviewPresentation(session);
			}
			this.emitStatus();
		}
		getSession() {
			this.assertActive("read the Mosaic session");
			return this.session ? cloneSessionState(this.session.state) : null;
		}
		subscribe(listener) {
			this.assertActive("subscribe to Mosaic status");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Mosaic status listener must be a function.");
			this.listeners.add(listener);
			return createDisposable(() => {
				this.listeners.delete(listener);
			});
		}
		enter(options = {}) {
			this.assertActive("enter Mosaic");
			if (this.session) throw new MosaicSessionError("Mosaic is already active.");
			if (!this.host.isImageLoaded()) throw new MosaicSessionError("Mosaic requires a loaded image.");
			if (!isRecord(options)) throw new MosaicValidationError("Mosaic enter options must be an object.");
			if (Object.keys(options).some((key) => key !== "configuration")) throw new MosaicValidationError("Mosaic enter options contain unknown keys.");
			const configuration = options.configuration ? normalizeConfiguration(this.configuration, options.configuration) : this.configuration;
			const source = this.requireBaseImage();
			this.assertSourcePolicy(source);
			const cache = createMosaicRasterCache(source);
			this.assertCachePolicy(cache);
			const preview = markSessionObject(createMosaicPreviewImage(this.host.fabric, source, cache), "mosaicPreviewImage");
			const brushPreview = markSessionObject(new this.host.fabric.Circle({
				left: 0,
				top: 0,
				radius: configuration.brushSizePx / 2,
				originX: "center",
				originY: "center",
				fill: configuration.preview.fill,
				stroke: configuration.preview.stroke,
				strokeWidth: configuration.preview.strokeWidth,
				strokeDashArray: configuration.preview.strokeDashArray ? [...configuration.preview.strokeDashArray] : null,
				strokeUniform: true,
				selectable: false,
				evented: false,
				excludeFromExport: true,
				objectCaching: false,
				visible: false
			}), "mosaicPreviewCircle");
			const canvas = this.host.requireCanvas("enter Mosaic");
			placeSessionObject(canvas, preview);
			placeSessionObject(canvas, brushPreview);
			const state = Object.freeze({
				sourceRevision: this.host.getGeometryRevision(),
				sourceWidthPx: cache.widthPx,
				sourceHeightPx: cache.heightPx,
				strokeCount: 0,
				pointCount: 0,
				isStrokeActive: false,
				dirtyRectangle: null,
				configuration
			});
			this.session = {
				state,
				cache,
				preview,
				brushPreview,
				previewInteraction: null,
				strokes: [],
				activeStrokeIndex: null,
				userPointCount: 0,
				interpolatedPointCount: 0
			};
			this.session.previewInteraction = this.bindBrushPreview(this.session);
			this.refreshBrushPreviewPresentation(this.session);
			this.host.requestRender();
			this.emitStatus();
		}
		beginStroke(value) {
			const session = this.requireSession("begin a Mosaic stroke");
			this.assertSourceCurrent(session);
			if (session.activeStrokeIndex !== null) throw new MosaicSessionError("A Mosaic stroke is already active.");
			const point = this.normalizePoint(value, session);
			this.assertPointBudget(session);
			this.assertInterpolatedPointBudget(session, 1);
			const stroke = {
				configuration: session.state.configuration,
				points: [point]
			};
			session.strokes.push(stroke);
			session.activeStrokeIndex = session.strokes.length - 1;
			session.userPointCount += 1;
			this.applyPreviewPoints(session, [point], stroke.configuration);
			session.interpolatedPointCount += 1;
			this.updateSessionState(session, true);
		}
		appendStroke(value) {
			const session = this.requireSession("append a Mosaic stroke");
			this.assertSourceCurrent(session);
			const strokeIndex = session.activeStrokeIndex;
			if (strokeIndex === null) throw new MosaicSessionError("Mosaic appendStroke requires an active stroke.");
			const stroke = session.strokes[strokeIndex];
			const point = this.normalizePoint(value, session);
			const previous = stroke.points[stroke.points.length - 1];
			if (previous.xPx === point.xPx && previous.yPx === point.yPx) return;
			this.assertPointBudget(session);
			const interpolated = interpolateMosaicPoints(previous, point, stroke.configuration.brushSizePx / 2);
			this.assertInterpolatedPointBudget(session, interpolated.length);
			stroke.points.push(point);
			session.userPointCount += 1;
			this.applyPreviewPoints(session, interpolated, stroke.configuration);
			session.interpolatedPointCount += interpolated.length;
			this.updateSessionState(session, true);
		}
		endStroke() {
			const session = this.requireSession("end a Mosaic stroke");
			if (session.activeStrokeIndex === null) throw new MosaicSessionError("Mosaic endStroke requires an active stroke.");
			session.activeStrokeIndex = null;
			this.updateSessionState(session, false);
		}
		cancel() {
			this.assertActive("cancel Mosaic");
			if (this.session) this.closeSession();
		}
		async commit(options) {
			var _a, _b;
			const session = this.requireSession("commit Mosaic");
			this.assertSourceCurrent(session);
			if (session.activeStrokeIndex !== null) throw new MosaicSessionError("End the active Mosaic stroke before commit.");
			const normalizedOptions = normalizeMosaicCommitOptions(options, session.state.configuration, (_b = (_a = this.host.getImageInfo()) === null || _a === void 0 ? void 0 : _a.mimeType) !== null && _b !== void 0 ? _b : null);
			const strokes = Object.freeze(session.strokes.map((stroke) => Object.freeze({
				configuration: Object.freeze({ ...stroke.configuration }),
				points: Object.freeze(stroke.points.map((point) => Object.freeze({ ...point })))
			})));
			const state = session.state;
			if (state.pointCount === 0) {
				this.closeSession();
				return;
			}
			this.hideBrushPreview(session);
			const mutationId = `${mosaicOperationIds.commit}:${++this.mutationSequence}`;
			const resources = {
				cache: null,
				replacement: null,
				replacedSource: null
			};
			let committed = false;
			try {
				await this.geometry.run({
					id: mutationId,
					kind: "raster-replace",
					operationId: mosaicOperationIds.commit,
					targetSize: {
						width: state.sourceWidthPx,
						height: state.sourceHeightPx
					},
					metadata: Object.freeze({
						sourceRevision: state.sourceRevision,
						strokeCount: state.strokeCount,
						pointCount: state.pointCount,
						dirtyRectangle: state.dirtyRectangle,
						bakeVisibleFilters: normalizedOptions.bakeVisibleFilters
					}),
					mutateBase: async ({ transaction, signal }) => {
						var _a;
						if (normalizedOptions.bakeVisibleFilters && this.visibleRasterBakeStatus === "incompatible") throw new MosaicIntegrationError("The installed visible-raster bake provider is incompatible.");
						if (normalizedOptions.bakeVisibleFilters && ((_a = this.visibleRasterBake) === null || _a === void 0 ? void 0 : _a.hasVisibleState())) await this.visibleRasterBake.bakeIntoBase(transaction);
						this.assertSourceDimensions(state);
						const source = this.requireBaseImage();
						this.assertSourcePolicy(source);
						const cache = createMosaicRasterCache(source);
						resources.cache = cache;
						this.assertCachePolicy(cache);
						const replayBudget = { count: 0 };
						for (const stroke of strokes) replayStroke(cache, stroke.points, stroke.configuration, replayBudget);
						const rendered = await renderMosaicImage(this.host, source, cache, normalizedOptions, signal);
						resources.replacement = rendered.image;
						resources.replacedSource = source;
						this.raster.replaceBaseImage(transaction, rendered.image, {
							baseScale: this.host.getBaseImageScale(),
							mimeType: rendered.mimeType
						});
						this.validateBaseImage(rendered.image, state);
					}
				});
				committed = true;
			} finally {
				if (resources.replacedSource && resources.replacedSource !== this.host.getBaseImage()) resources.replacedSource.dispose();
				if (this.session === session) this.closeSession();
				disposeMosaicRasterCache(resources.cache);
				if (!committed && resources.replacement && this.host.getBaseImage() !== resources.replacement) resources.replacement.dispose();
			}
		}
		ownsPreview(object) {
			var _a, _b;
			return ((_a = this.session) === null || _a === void 0 ? void 0 : _a.preview) === object || ((_b = this.session) === null || _b === void 0 ? void 0 : _b.brushPreview) === object;
		}
		closeForImage() {
			if (this.session) this.closeSession();
		}
		dispose() {
			if (this.disposed) return;
			if (this.session) this.closeSession();
			this.listeners.clear();
			this.disposed = true;
		}
		bindBrushPreview(session) {
			const canvas = this.host.requireCanvas("bind the Mosaic brush preview");
			const stopMoving = canvas.on("mouse:move", (event) => {
				const point = event.scenePoint;
				if (!point || !Number.isFinite(point.x) || !Number.isFinite(point.y)) {
					this.hideBrushPreview(session);
					return;
				}
				this.moveBrushPreview(session, point);
			});
			const stopLeaving = canvas.on("mouse:out", () => this.hideBrushPreview(session));
			return createDisposable(() => {
				stopLeaving();
				stopMoving();
			});
		}
		moveBrushPreview(session, scenePoint) {
			if (this.session !== session) return;
			const baseImage = this.requireBaseImage();
			const imagePoint = new this.host.fabric.Point(scenePoint.x, scenePoint.y).transform(this.host.fabric.util.invertTransform(baseImage.calcTransformMatrix()));
			const halfWidth = Number(baseImage.width) / 2;
			const halfHeight = Number(baseImage.height) / 2;
			if (imagePoint.x < -halfWidth || imagePoint.x >= halfWidth || imagePoint.y < -halfHeight || imagePoint.y >= halfHeight) {
				this.hideBrushPreview(session);
				return;
			}
			session.brushPreview.set({
				left: scenePoint.x,
				top: scenePoint.y,
				visible: true
			});
			session.brushPreview.setCoords();
			this.host.requestRender();
		}
		hideBrushPreview(session) {
			if (this.session !== session || session.brushPreview.visible === false) return;
			session.brushPreview.set({ visible: false });
			this.host.requestRender();
		}
		refreshBrushPreviewPresentation(session) {
			const baseImage = this.requireBaseImage();
			session.brushPreview.set({
				radius: session.state.configuration.brushSizePx / 2,
				fill: session.state.configuration.preview.fill,
				stroke: session.state.configuration.preview.stroke,
				strokeWidth: session.state.configuration.preview.strokeWidth,
				strokeDashArray: session.state.configuration.preview.strokeDashArray ? [...session.state.configuration.preview.strokeDashArray] : null,
				scaleX: baseImage.scaleX,
				scaleY: baseImage.scaleY,
				angle: baseImage.angle,
				skewX: baseImage.skewX,
				skewY: baseImage.skewY,
				flipX: baseImage.flipX,
				flipY: baseImage.flipY
			});
			session.brushPreview.setCoords();
			placeSessionObject(this.host.requireCanvas("refresh the Mosaic brush preview"), session.brushPreview);
			this.host.requestRender();
		}
		applyPreviewPoints(session, points, configuration) {
			let dirty = null;
			for (const point of points) dirty = mergeDirtyRectangles(dirty, applyCircularMosaic(session.cache.imageData, {
				...point,
				radiusPx: configuration.brushSizePx / 2,
				blockSizePx: configuration.pixelBlockSizePx
			}));
			if (!dirty) return;
			writeMosaicDirtyRegion(session.cache.context, session.cache.imageData, dirty);
			session.preview.dirty = true;
			session.state = Object.freeze({
				...session.state,
				dirtyRectangle: mergeDirtyRectangles(session.state.dirtyRectangle, dirty)
			});
			this.host.requestRender();
		}
		updateSessionState(session, isStrokeActive) {
			session.state = Object.freeze({
				...session.state,
				strokeCount: session.strokes.length,
				pointCount: session.userPointCount,
				isStrokeActive
			});
			this.emitStatus();
		}
		normalizePoint(value, session) {
			if (!isRecord(value)) throw new MosaicValidationError("Mosaic point must be an object.");
			if (Object.keys(value).some((key) => key !== "xPx" && key !== "yPx")) throw new MosaicValidationError("Mosaic point contains unknown keys.");
			const xPx = value.xPx;
			const yPx = value.yPx;
			if (typeof xPx !== "number" || typeof yPx !== "number" || !Number.isFinite(xPx) || !Number.isFinite(yPx) || xPx < 0 || yPx < 0 || xPx >= session.state.sourceWidthPx || yPx >= session.state.sourceHeightPx) throw new MosaicValidationError("Mosaic point must be finite and within natural image bounds.");
			return Object.freeze({
				xPx,
				yPx
			});
		}
		assertPointBudget(session) {
			if (session.userPointCount >= session.state.configuration.maxPointCount) throw new MosaicValidationError("Mosaic point count exceeds maxPointCount.");
		}
		assertInterpolatedPointBudget(session, additionalPointCount) {
			if (session.interpolatedPointCount + additionalPointCount > MAX_INTERPOLATED_POINT_COUNT) throw new MosaicValidationError("Mosaic interpolation exceeds the safe processing budget.");
		}
		closeSession() {
			const session = this.session;
			if (!session) return;
			this.session = null;
			if (session.previewInteraction) {
				try {
					observePromise(Promise.resolve(session.previewInteraction.dispose()), (error) => {
						this.host.reportWarning(error, "Mosaic brush preview cleanup failed.");
					});
				} catch (error) {
					this.host.reportWarning(error, "Mosaic brush preview cleanup failed.");
				}
				session.previewInteraction = null;
			}
			const canvas = this.host.getCanvas();
			if (canvas === null || canvas === void 0 ? void 0 : canvas.getObjects().includes(session.brushPreview)) canvas.remove(session.brushPreview);
			if (canvas === null || canvas === void 0 ? void 0 : canvas.getObjects().includes(session.preview)) canvas.remove(session.preview);
			session.brushPreview.dispose();
			session.preview.dispose();
			disposeMosaicRasterCache(session.cache);
			this.host.requestRender();
			this.emitStatus();
		}
		requireSession(operation) {
			this.assertActive(operation);
			if (!this.session) throw new MosaicSessionError(`Cannot ${operation} without an active Mosaic session.`);
			return this.session;
		}
		requireBaseImage() {
			const baseImage = this.host.getBaseImage();
			if (!baseImage) throw new MosaicSessionError("Mosaic requires a loaded image.");
			return baseImage;
		}
		assertSourceCurrent(session) {
			if (!this.host.isImageLoaded() || this.host.getGeometryRevision() !== session.state.sourceRevision) throw new MosaicSessionError("Mosaic source revision is stale.");
			this.assertSourceDimensions(session.state);
		}
		assertSourceDimensions(state) {
			const baseImage = this.requireBaseImage();
			if (Number(baseImage.width) !== state.sourceWidthPx || Number(baseImage.height) !== state.sourceHeightPx) throw new MosaicSessionError("Mosaic source dimensions changed during the session.");
		}
		assertSourcePolicy(source) {
			const policy = this.host.getImageResourcePolicy();
			if (source.width > policy.maxExportDimension || source.height > policy.maxExportDimension || !isPixelAreaWithinBudget(source.width, source.height, Math.min(policy.maxInputPixels, policy.maxExportPixels))) throw new MosaicValidationError("Mosaic dimensions exceed the Core resource policy.");
		}
		assertCachePolicy(cache) {
			const policy = this.host.getImageResourcePolicy();
			const pixelBudget = Math.min(policy.maxInputPixels, policy.maxExportPixels);
			if (cache.widthPx > policy.maxExportDimension || cache.heightPx > policy.maxExportDimension || !isPixelAreaWithinBudget(cache.widthPx, cache.heightPx, pixelBudget)) {
				disposeMosaicRasterCache(cache);
				throw new MosaicValidationError("Mosaic dimensions exceed the Core resource policy.");
			}
		}
		validateBaseImage(image, state) {
			const canvas = this.host.requireCanvas("validate Mosaic");
			const baseImages = canvas.getObjects().filter((object) => object.editorObjectKind === "baseImage");
			if (this.host.getBaseImage() !== image || baseImages.length !== 1 || baseImages[0] !== image || canvas.getObjects()[0] !== image || image.width !== state.sourceWidthPx || image.height !== state.sourceHeightPx || image.selectable !== false || image.evented !== false) throw new MosaicValidationError("Mosaic violated the Base Image invariant.");
		}
		status() {
			return Object.freeze({
				isActive: this.isActive,
				session: this.session ? cloneSessionState(this.session.state) : null
			});
		}
		emitStatus() {
			if (this.disposed || this.listeners.size === 0) return;
			const status = this.status();
			for (const listener of [...this.listeners]) try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "A Mosaic status listener failed.");
			}
		}
		assertActive(operation) {
			if (this.disposed || this.host.isDisposed()) throw new MosaicSessionError(`Cannot ${operation} after Mosaic disposal.`);
		}
	};

// dist/esm/plugins/mosaic/index.js
	const MOSAIC_TOOL_ID$1 = "plugin:mosaic";
	const mosaicPreviewDomains = [
		"base-image",
		"overlay",
		"selection",
		"state"
	];
	const mosaicMutationDomains = [
		"document",
		"base-image",
		"geometry",
		"raster",
		"overlay",
		"selection",
		"state"
	];
	const mosaicPluginRef = definePluginRef("plugin:mosaic", "1.0.0");
	function mosaicPlugin(options = {}) {
		const configuration = resolveMosaicConfiguration(options);
		let controller = null;
		return definePlugin({
			ref: mosaicPluginRef,
			manifest: {
				id: mosaicPluginRef.id,
				version: "1.0.0",
				apiVersion: mosaicPluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: CORE_STATUS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: IMAGE_RESOURCE_POLICY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RENDER_REQUEST_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: RASTER_MUTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: SNAPSHOT_REGISTRATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: GEOMETRY_MUTATION_CAPABILITY,
						range: "^1.0.0"
					}
				],
				optional: [{
					token: VISIBLE_RASTER_BAKE_CAPABILITY,
					range: "^1.0.0"
				}],
				permissions: [
					"fabric:objects",
					"fabric:canvas-read",
					"core:raster-mutation",
					"core:geometry-participant"
				]
			},
			setupMode: "sync",
			setup(context) {
				const status = context.capabilities.require(CORE_STATUS_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabricRuntime = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const resourcePolicy = context.capabilities.require(IMAGE_RESOURCE_POLICY_CAPABILITY);
				const render = context.capabilities.require(RENDER_REQUEST_CAPABILITY);
				const raster = context.capabilities.require(RASTER_MUTATION_CAPABILITY);
				const snapshots = context.capabilities.require(SNAPSHOT_REGISTRATION_CAPABILITY);
				const geometry = context.capabilities.require(GEOMETRY_MUTATION_CAPABILITY);
				const visibleRasterBake = context.capabilities.optional(VISIBLE_RASTER_BAKE_CAPABILITY);
				controller = new MosaicController(Object.freeze({
					...status,
					...diagnostics,
					...fabricRuntime,
					...canvas,
					...baseImage,
					...resourcePolicy,
					...render
				}), geometry, raster, visibleRasterBake, context.capabilities.getOptionalStatus(VISIBLE_RASTER_BAKE_CAPABILITY), configuration);
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(mosaicPluginRef.id);
					return controller;
				};
				for (const operationId of [
					mosaicOperationIds.enter,
					mosaicOperationIds.beginStroke,
					mosaicOperationIds.appendStroke,
					mosaicOperationIds.endStroke,
					mosaicOperationIds.cancel,
					mosaicOperationIds.configure
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: mosaicPreviewDomains,
					reentrancy: "queue"
				}));
				context.disposables.add(context.operations.register({
					id: mosaicOperationIds.commit,
					mode: "mutation",
					conflictDomains: mosaicMutationDomains,
					reentrancy: "queue"
				}));
				context.disposables.add(context.tools.register({
					id: MOSAIC_TOOL_ID$1,
					enter: () => void 0,
					exit: () => {
						if (controller === null || controller === void 0 ? void 0 : controller.isActive) controller.cancel();
					},
					canRunOperation: (operationId) => operationId.startsWith("mosaic:") || operationId === cropOperationIds.enter || operationId === coreOperationIds.loadImage || operationId === coreOperationIds.commitLoadImage || operationId === coreOperationIds.loadState || operationId === coreOperationIds.export
				}));
				context.disposables.add(snapshots.registerTransientObject(mosaicPluginRef.id, (object) => {
					var _a;
					return (_a = controller === null || controller === void 0 ? void 0 : controller.ownsPreview(object)) !== null && _a !== void 0 ? _a : false;
				}));
				const runPreviewOperation = (operationId, value, task) => context.operations.run(operationId, value, (args) => task(requireController(), args));
				return Object.freeze({
					get isActive() {
						return requireController().isActive;
					},
					enter: (enterOptions) => runPreviewOperation(mosaicOperationIds.enter, enterOptions !== null && enterOptions !== void 0 ? enterOptions : {}, async (mosaic, value) => {
						if (mosaic.isActive) {
							mosaic.enter(value);
							return;
						}
						await context.tools.enter(MOSAIC_TOOL_ID$1);
						try {
							mosaic.enter(value);
						} catch (error) {
							await context.tools.exit("operation");
							throw error;
						}
					}),
					beginStroke: (point) => runPreviewOperation(mosaicOperationIds.beginStroke, point, (mosaic, value) => mosaic.beginStroke(value)),
					appendStroke: (point) => runPreviewOperation(mosaicOperationIds.appendStroke, point, (mosaic, value) => mosaic.appendStroke(value)),
					endStroke: () => runPreviewOperation(mosaicOperationIds.endStroke, void 0, (mosaic) => mosaic.endStroke()),
					commit: async (commitOptions) => {
						try {
							await requireController().commit(commitOptions);
						} finally {
							if (context.tools.getActiveToolId() === MOSAIC_TOOL_ID$1) await context.tools.exit("operation");
						}
					},
					cancel: () => runPreviewOperation(mosaicOperationIds.cancel, void 0, async (mosaic) => {
						mosaic.cancel();
						if (context.tools.getActiveToolId() === MOSAIC_TOOL_ID$1) await context.tools.exit("requested");
					}),
					configure: (patch) => runPreviewOperation(mosaicOperationIds.configure, patch, (mosaic, value) => mosaic.configure(value)),
					getConfiguration: () => requireController().getConfiguration(),
					getSession: () => requireController().getSession(),
					subscribe: (listener) => requireController().subscribe(listener)
				});
			},
			onImageCleared(context) {
				if (context.tools.getActiveToolId() === MOSAIC_TOOL_ID$1) return context.tools.exit("operation");
				controller === null || controller === void 0 || controller.closeForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/annotation-text/text-controller.js
	const TEXT_ANNOTATION_KIND = "annotation:text";
	const TEXT_PLUGIN_ID = "annotation:text";
	const MAX_TEXT_LENGTH = 2e4;
	const MAX_FONT_FIELD_LENGTH = 256;
	const MAX_TEXT_OBJECT_BYTES = 262144;
	const MAX_TEXT_WIDTH = 1e5;
	const MAX_COORDINATE$1 = 1e7;
	function isPlainRecord$3(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function validateText(value, label = "Text") {
		if (typeof value !== "string" || value.length > MAX_TEXT_LENGTH) throw new AnnotationValidationError(`${label} must be a string of at most ${MAX_TEXT_LENGTH} characters.`);
		return value;
	}
	function validateFontField(value, label) {
		if (typeof value !== "string" || value.length === 0 || value.trim() !== value || value.length > MAX_FONT_FIELD_LENGTH || [...value].some((character) => character.charCodeAt(0) < 32)) throw new AnnotationValidationError(`${label} is invalid.`);
		return value;
	}
	function validateFontWeight(value) {
		if (typeof value === "string" && value.length > 0 && value.length <= 32 && value.trim() === value || typeof value === "number" && Number.isFinite(value) && value >= 1 && value <= 1e3) return value;
		throw new AnnotationValidationError("Text font weight is invalid.");
	}
	function validateFiniteRange(value, label, minimum, maximum) {
		if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) throw new AnnotationValidationError(`${label} must be from ${minimum} to ${maximum}.`);
		return value;
	}
	function validateBoolean(value, label) {
		if (typeof value !== "boolean") throw new AnnotationValidationError(`${label} must be boolean.`);
		return value;
	}
	function validateAlignment(value) {
		if (value === "left" || value === "center" || value === "right" || value === "justify") return value;
		throw new AnnotationValidationError("Text alignment is invalid.");
	}
	function validateFallbacks(value) {
		if (!Array.isArray(value) || value.length > 8) throw new AnnotationValidationError("Text font fallbacks are invalid.");
		return Object.freeze([...new Set(value.map((entry) => validateFontField(entry, "Text font fallback")))]);
	}
	const defaultConfiguration$1 = Object.freeze({
		defaultText: "Text",
		fontSize: 24,
		fontFamily: "Arial",
		fontFallbacks: Object.freeze(["sans-serif"]),
		fontWeight: "normal",
		fill: "#111111",
		backgroundColor: "",
		textAlign: "left",
		width: 220,
		opacity: 1,
		selectable: true,
		evented: true,
		editable: true,
		bindToImageTransform: false,
		reflectionBehavior: "preserve-readable",
		namePrefix: "Text"
	});
	function resolveTextConfiguration(value = {}, base = defaultConfiguration$1) {
		if (!isPlainRecord$3(value)) throw new AnnotationValidationError("Text configuration must be a plain object.");
		const allowed = new Set(Object.keys(defaultConfiguration$1));
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Text configuration contains unknown keys.");
		const merged = {
			...base,
			...value
		};
		if (merged.reflectionBehavior !== "preserve-readable" && merged.reflectionBehavior !== "mirror") throw new AnnotationValidationError("Text reflection behavior is invalid.");
		return Object.freeze({
			defaultText: validateText(merged.defaultText, "Default Text"),
			fontSize: validateFiniteRange(merged.fontSize, "Text font size", 1, 512),
			fontFamily: validateFontField(merged.fontFamily, "Text font family"),
			fontFallbacks: validateFallbacks(merged.fontFallbacks),
			fontWeight: validateFontWeight(merged.fontWeight),
			fill: validateFontField(merged.fill, "Text fill"),
			backgroundColor: merged.backgroundColor === "" ? "" : validateFontField(merged.backgroundColor, "Text background color"),
			textAlign: validateAlignment(merged.textAlign),
			width: validateFiniteRange(merged.width, "Text width", 1, MAX_TEXT_WIDTH),
			opacity: validateFiniteRange(merged.opacity, "Text opacity", 0, 1),
			selectable: validateBoolean(merged.selectable, "Text selectable"),
			evented: validateBoolean(merged.evented, "Text evented"),
			editable: validateBoolean(merged.editable, "Text editable"),
			bindToImageTransform: validateBoolean(merged.bindToImageTransform, "Text transform binding"),
			reflectionBehavior: merged.reflectionBehavior,
			namePrefix: validateFontField(merged.namePrefix, "Text name prefix")
		});
	}
	function resolvedFontFamily(primary, fallbacks) {
		return [primary, ...fallbacks].join(", ");
	}
	function normalizeFeatureUpdate$1(value) {
		if (!isPlainRecord$3(value)) throw new AnnotationValidationError("Text update must be a plain object.");
		const allowed = /* @__PURE__ */ new Set([
			"text",
			"fontSize",
			"fontFamily",
			"fontWeight",
			"fill",
			"backgroundColor",
			"textAlign",
			"width",
			"opacity",
			"left",
			"top",
			"angle",
			"scaleX",
			"scaleY",
			"skewX",
			"skewY",
			"flipX",
			"flipY"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Text update contains unknown keys.");
		const geometry = {};
		for (const key of [
			"left",
			"top",
			"angle",
			"scaleX",
			"scaleY",
			"skewX",
			"skewY"
		]) if (value[key] !== void 0) geometry[key] = validateFiniteRange(value[key], `Text ${key}`, -1e7, MAX_COORDINATE$1);
		for (const key of ["flipX", "flipY"]) if (value[key] !== void 0) {
			if (typeof value[key] !== "boolean") throw new AnnotationValidationError(`Text ${key} must be boolean.`);
			geometry[key] = value[key];
		}
		return Object.freeze({
			...geometry,
			...value.text !== void 0 ? { text: validateText(value.text) } : {},
			...value.fontSize !== void 0 ? { fontSize: validateFiniteRange(value.fontSize, "Text font size", 1, 512) } : {},
			...value.fontFamily !== void 0 ? { fontFamily: validateFontField(value.fontFamily, "Text font family") } : {},
			...value.fontWeight !== void 0 ? { fontWeight: validateFontWeight(value.fontWeight) } : {},
			...value.fill !== void 0 ? { fill: validateFontField(value.fill, "Text fill") } : {},
			...value.backgroundColor !== void 0 ? { backgroundColor: value.backgroundColor === "" ? "" : validateFontField(value.backgroundColor, "Text background color") } : {},
			...value.textAlign !== void 0 ? { textAlign: validateAlignment(value.textAlign) } : {},
			...value.width !== void 0 ? { width: validateFiniteRange(value.width, "Text width", 1, MAX_TEXT_WIDTH) } : {},
			...value.opacity !== void 0 ? { opacity: validateFiniteRange(value.opacity, "Text opacity", 0, 1) } : {}
		});
	}
	function sharedUpdate$1(value) {
		return Object.freeze({
			...value.name !== void 0 ? { name: value.name } : {},
			...value.metadata !== void 0 ? { metadata: value.metadata } : {},
			...value.hidden !== void 0 ? { hidden: value.hidden } : {},
			...value.locked !== void 0 ? { locked: value.locked } : {}
		});
	}
	function featureUpdate(value, currentFontFamily = "Arial") {
		var _a;
		const fontFamily = value.fontFamily !== void 0 || value.fontFallbacks !== void 0 ? resolvedFontFamily((_a = value.fontFamily) !== null && _a !== void 0 ? _a : currentFontFamily.split(",")[0].trim(), value.fontFallbacks ? validateFallbacks(value.fontFallbacks) : []) : void 0;
		return normalizeFeatureUpdate$1({
			...value.text !== void 0 ? { text: value.text } : {},
			...value.fontSize !== void 0 ? { fontSize: value.fontSize } : {},
			...fontFamily !== void 0 ? { fontFamily } : {},
			...value.fontWeight !== void 0 ? { fontWeight: value.fontWeight } : {},
			...value.fill !== void 0 ? { fill: value.fill } : {},
			...value.backgroundColor !== void 0 ? { backgroundColor: value.backgroundColor } : {},
			...value.textAlign !== void 0 ? { textAlign: value.textAlign } : {},
			...value.width !== void 0 ? { width: value.width } : {},
			...value.opacity !== void 0 ? { opacity: value.opacity } : {}
		});
	}
	function isSerializedText(value) {
		if (!isPlainRecord$3(value)) return false;
		try {
			if (!isSafeSerializedFabricObject(value, { rootTypes: ["textbox"] })) return false;
			const bytes = new TextEncoder().encode(JSON.stringify(value)).byteLength;
			const type = typeof value.type === "string" ? value.type.toLowerCase() : "";
			return bytes <= MAX_TEXT_OBJECT_BYTES && type === "textbox" && typeof value.text === "string" && value.text.length <= MAX_TEXT_LENGTH && Number.isFinite(value.left) && Number.isFinite(value.top) && Number.isFinite(value.width) && Number.isFinite(value.fontSize);
		} catch {
			return false;
		}
	}
	function isTextStateData(value) {
		if (!isPlainRecord$3(value) || value.version !== 1) return false;
		try {
			validateText(value.text);
			validateFiniteRange(value.fontSize, "Text font size ratio", 1e-7, 100);
			validateFiniteRange(value.width, "Text width ratio", 1e-7, 100);
			validateFontField(value.fontFamily, "Text font family");
			validateFontWeight(value.fontWeight);
			validateFontField(value.fill, "Text fill");
			if (value.backgroundColor !== "") validateFontField(value.backgroundColor, "Text background color");
			validateAlignment(value.textAlign);
			validateFiniteRange(value.lineHeight, "Text line height", .1, 10);
			validateFiniteRange(value.opacity, "Text opacity", 0, 1);
			return Object.keys(value).every((key) => [
				"version",
				"text",
				"fontSize",
				"width",
				"fontFamily",
				"fontWeight",
				"fill",
				"backgroundColor",
				"textAlign",
				"lineHeight",
				"opacity"
			].includes(key));
		} catch {
			return false;
		}
	}
	var TextAnnotationController = class {
		constructor(host, annotations, authoring, options) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "annotations", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: annotations
			});
			Object.defineProperty(this, "authoring", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: authoring
			});
			Object.defineProperty(this, "configuration", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "session", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "committingEditing", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "editingCommit", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "previewSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "nameSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.configuration = resolveTextConfiguration(options);
		}
		featureDefinition() {
			return Object.freeze({
				kind: TEXT_ANNOTATION_KIND,
				ownerPluginId: TEXT_PLUGIN_ID,
				classify: (object) => object instanceof this.host.fabric.Textbox,
				codec: {
					type: "annotation:textbox",
					version: "1.0.0",
					serialize: (object) => {
						const serialized = object.toObject();
						if (!isSerializedText(serialized)) throw new AnnotationValidationError("Text Annotation serialization produced malformed data.");
						return serialized;
					},
					validate: isSerializedText,
					deserialize: async (value, context) => {
						if (!isSerializedText(value)) throw new AnnotationValidationError("Serialized Text Annotation data is malformed.");
						const object = (await context.fabric.util.enlivenObjects([value]))[0];
						if (!(object instanceof context.fabric.Textbox)) throw new AnnotationValidationError("Serialized Text Annotation did not restore a Textbox.");
						return object;
					}
				},
				stateCodec: {
					type: "annotation:text",
					version: "1.0.0",
					serialize: (object, context) => {
						const text = object;
						return Object.freeze({
							geometry: captureOverlayStateBounds(text, context),
							data: Object.freeze({
								version: 1,
								text: text.text,
								fontSize: context.toImageNormalizedScalar(text.fontSize),
								width: context.toImageNormalizedScalar(text.width),
								fontFamily: text.fontFamily,
								fontWeight: text.fontWeight,
								fill: typeof text.fill === "string" ? text.fill : "#111111",
								backgroundColor: typeof text.backgroundColor === "string" ? text.backgroundColor : "",
								textAlign: validateAlignment(text.textAlign),
								lineHeight: text.lineHeight,
								opacity: text.opacity
							})
						});
					},
					validate: (value) => isOverlayStateBoundsGeometry(value.geometry) && isTextStateData(value.data),
					deserialize: (value, context) => {
						if (!isOverlayStateBoundsGeometry(value.geometry) || !isTextStateData(value.data)) throw new AnnotationValidationError("Serialized Text Annotation State data is malformed.");
						const data = value.data;
						const object = new this.host.fabric.Textbox(data.text, {
							left: 0,
							top: 0,
							width: context.toCanvasScalar(data.width),
							fontSize: context.toCanvasScalar(data.fontSize),
							fontFamily: data.fontFamily,
							fontWeight: data.fontWeight,
							fill: data.fill,
							backgroundColor: data.backgroundColor,
							textAlign: data.textAlign,
							lineHeight: data.lineHeight,
							opacity: data.opacity,
							originX: "left",
							originY: "top"
						});
						restoreOverlayStateBounds(object, value.geometry, context, this.host.fabric);
						return object;
					}
				},
				normalizeUpdate: normalizeFeatureUpdate$1,
				hasUpdate: (object, patch) => Object.entries(patch).some(([key, value]) => !Object.is(Reflect.get(object, key), value)),
				applyUpdate: (object, patch) => {
					object.set(patch);
					object.setCoords();
				},
				bindToImageTransform: () => this.configuration.bindToImageTransform,
				preserveReadable: () => this.configuration.reflectionBehavior === "preserve-readable"
			});
		}
		async create(options = {}) {
			var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l, _m, _o, _p, _q, _r;
			this.assertActive("create Text");
			this.assertImageLoaded();
			if (!isPlainRecord$3(options)) throw new AnnotationValidationError("Text creation options must be a plain object.");
			const creation = options;
			const text = validateText((_a = creation.text) !== null && _a !== void 0 ? _a : this.configuration.defaultText);
			const left = validateFiniteRange((_b = creation.left) !== null && _b !== void 0 ? _b : 10, "Text left", -1e7, MAX_COORDINATE$1);
			const top = validateFiniteRange((_c = creation.top) !== null && _c !== void 0 ? _c : 10, "Text top", -1e7, MAX_COORDINATE$1);
			const width = validateFiniteRange((_d = creation.width) !== null && _d !== void 0 ? _d : this.configuration.width, "Text width", 1, MAX_TEXT_WIDTH);
			const fontSize = validateFiniteRange((_e = creation.fontSize) !== null && _e !== void 0 ? _e : this.configuration.fontSize, "Text font size", 1, 512);
			const primaryFont = validateFontField((_f = creation.fontFamily) !== null && _f !== void 0 ? _f : this.configuration.fontFamily, "Text font family");
			const fallbacks = creation.fontFallbacks ? validateFallbacks(creation.fontFallbacks) : this.configuration.fontFallbacks;
			const object = new this.host.fabric.Textbox(text, {
				left,
				top,
				width,
				fontSize,
				fontFamily: resolvedFontFamily(primaryFont, fallbacks),
				fontWeight: validateFontWeight((_g = creation.fontWeight) !== null && _g !== void 0 ? _g : this.configuration.fontWeight),
				fill: (_h = creation.fill) !== null && _h !== void 0 ? _h : this.configuration.fill,
				backgroundColor: (_j = creation.backgroundColor) !== null && _j !== void 0 ? _j : this.configuration.backgroundColor,
				textAlign: validateAlignment((_k = creation.textAlign) !== null && _k !== void 0 ? _k : this.configuration.textAlign),
				opacity: validateFiniteRange((_l = creation.opacity) !== null && _l !== void 0 ? _l : this.configuration.opacity, "Text opacity", 0, 1),
				angle: validateFiniteRange((_m = creation.angle) !== null && _m !== void 0 ? _m : 0, "Text angle", -36e4, 36e4),
				selectable: (_o = creation.selectable) !== null && _o !== void 0 ? _o : this.configuration.selectable,
				evented: (_p = creation.evented) !== null && _p !== void 0 ? _p : this.configuration.evented,
				editable: (_q = creation.editable) !== null && _q !== void 0 ? _q : this.configuration.editable,
				originX: "left",
				originY: "top"
			});
			return this.authoring.create({
				kind: TEXT_ANNOTATION_KIND,
				object,
				name: (_r = creation.name) !== null && _r !== void 0 ? _r : `${this.configuration.namePrefix} ${++this.nameSequence}`,
				...creation.metadata === void 0 ? {} : { metadata: creation.metadata },
				...creation.hidden === void 0 ? {} : { hidden: creation.hidden },
				...creation.locked === void 0 ? {} : { locked: creation.locked },
				...creation.select === void 0 ? {} : { select: creation.select },
				operationId: "annotation-text:create"
			});
		}
		enter() {
			this.assertActive("enter the Text tool");
			this.assertImageLoaded();
		}
		async beginEditing(id) {
			var _a;
			this.assertActive("begin Text editing");
			this.assertImageLoaded();
			if (this.session) throw new AnnotationValidationError("A Text editing session is already active.");
			const descriptor = this.annotations.get(id);
			const source = this.authoring.getObject(id, TEXT_ANNOTATION_KIND);
			if (!descriptor || !source) throw new AnnotationValidationError(`Text Annotation "${id}" was not found.`);
			if (descriptor.locked) throw new AnnotationValidationError("Locked Text cannot enter editing.");
			const preview = await source.clone();
			const previewId = `annotation-text:edit:${++this.previewSequence}`;
			let visibility = null;
			let added = false;
			try {
				preview.set({
					visible: true,
					selectable: true,
					evented: true,
					editable: true
				});
				visibility = this.authoring.hideForPreview([id]);
				this.authoring.addPreview({
					id: previewId,
					ownerKind: TEXT_ANNOTATION_KIND,
					object: preview,
					interactive: true,
					select: false
				});
				added = true;
				(_a = preview.enterEditing) === null || _a === void 0 || _a.call(preview);
			} catch (error) {
				try {
					if (added) this.authoring.removePreview([previewId]);
					else preview.dispose();
				} finally {
					await Promise.resolve(visibility === null || visibility === void 0 ? void 0 : visibility.dispose());
				}
				throw error;
			}
			const editingExited = () => {
				var _a;
				if (((_a = this.session) === null || _a === void 0 ? void 0 : _a.preview) !== preview || this.committingEditing) return;
				observePromise(this.commitEditing(), (error) => this.host.reportWarning(error, "Text editing could not be committed after focus changed."));
			};
			this.session = Object.freeze({
				annotationId: id,
				previewId,
				preview,
				visibility,
				stopEditingListener: preview.on("editing:exited", editingExited)
			});
			this.emitStatus();
		}
		commitEditing() {
			if (this.editingCommit) return this.editingCommit;
			this.editingCommit = this.performCommitEditing().finally(() => {
				this.editingCommit = null;
			});
			return this.editingCommit;
		}
		async performCommitEditing() {
			var _a;
			this.assertActive("commit Text editing");
			const session = this.session;
			if (!session || this.committingEditing) return;
			const patch = normalizeFeatureUpdate$1({
				left: session.preview.left,
				top: session.preview.top,
				angle: session.preview.angle,
				scaleX: session.preview.scaleX,
				scaleY: session.preview.scaleY,
				skewX: session.preview.skewX,
				skewY: session.preview.skewY,
				flipX: session.preview.flipX,
				flipY: session.preview.flipY,
				text: String((_a = session.preview.text) !== null && _a !== void 0 ? _a : ""),
				fontSize: session.preview.fontSize,
				fontFamily: session.preview.fontFamily,
				fontWeight: session.preview.fontWeight,
				fill: session.preview.fill,
				backgroundColor: session.preview.backgroundColor,
				textAlign: session.preview.textAlign,
				width: session.preview.width,
				opacity: session.preview.opacity
			});
			if (!this.annotations.get(session.annotationId)) {
				this.closeSession();
				return;
			}
			this.committingEditing = true;
			try {
				await this.authoring.updateFeature({
					id: session.annotationId,
					kind: TEXT_ANNOTATION_KIND,
					patch,
					operationId: "annotation-text:commit-edit"
				});
				this.closeSession();
			} catch (error) {
				if (this.session === session && !session.preview.canvas && this.annotations.get(session.annotationId)) {
					await session.visibility.dispose();
					const visibility = this.authoring.hideForPreview([session.annotationId]);
					this.authoring.addPreview({
						id: session.previewId,
						ownerKind: TEXT_ANNOTATION_KIND,
						object: session.preview,
						interactive: true,
						select: false
					});
					this.session = Object.freeze({
						...session,
						visibility
					});
				}
				throw error;
			} finally {
				this.committingEditing = false;
			}
		}
		cancelEditing() {
			this.assertActive("cancel Text editing");
			if (!this.session) return;
			this.closeSession();
		}
		update(id, patch) {
			var _a, _b, _c, _d;
			this.assertActive("update Text");
			if (!isPlainRecord$3(patch)) return Promise.reject(new AnnotationValidationError("Text update must be an object."));
			if (((_a = this.session) === null || _a === void 0 ? void 0 : _a.annotationId) === id) {
				const shared = sharedUpdate$1(patch);
				if (Object.keys(shared).length > 0) return Promise.reject(new AnnotationValidationError("Commit or cancel Text editing before updating shared Annotation fields."));
				const featurePatch = featureUpdate(patch, this.session.preview.fontFamily);
				if (Object.keys(featurePatch).length === 0) return Promise.resolve();
				const preview = this.session.preview;
				preview.set(featurePatch);
				(_b = preview.initDimensions) === null || _b === void 0 || _b.call(preview);
				if (featurePatch.text !== void 0 && preview.hiddenTextarea) {
					preview.hiddenTextarea.value = featurePatch.text;
					const cursor = preview.graphemeSplit(featurePatch.text).length;
					preview.setSelectionStart(cursor);
					preview.setSelectionEnd(cursor);
				}
				preview.setCoords();
				(_c = preview.canvas) === null || _c === void 0 || _c.requestRenderAll();
				this.emitStatus();
				return Promise.resolve();
			}
			return this.authoring.updateFeature({
				id,
				kind: TEXT_ANNOTATION_KIND,
				patch: featureUpdate(patch, (_d = this.authoring.getObject(id, "annotation:text")) === null || _d === void 0 ? void 0 : _d.fontFamily),
				shared: sharedUpdate$1(patch),
				operationId: "annotation-text:update"
			});
		}
		configure(patch) {
			this.assertActive("configure Text");
			this.configuration = resolveTextConfiguration(patch, this.configuration);
			this.emitStatus();
		}
		getConfiguration() {
			this.assertActive("read Text configuration");
			return Object.freeze({
				...this.configuration,
				fontFallbacks: Object.freeze([...this.configuration.fontFallbacks])
			});
		}
		getEditingSession() {
			var _a;
			this.assertActive("read Text editing state");
			return this.session ? Object.freeze({
				annotationId: this.session.annotationId,
				text: String((_a = this.session.preview.text) !== null && _a !== void 0 ? _a : "")
			}) : null;
		}
		subscribe(listener) {
			this.assertActive("subscribe to Text status");
			if (typeof listener !== "function") throw new AnnotationValidationError("Text status listener must be a function.");
			this.listeners.add(listener);
			return createDisposable(() => {
				this.listeners.delete(listener);
			});
		}
		closeForImage() {
			if (this.session) this.closeSession();
		}
		dispose() {
			if (this.disposed) return;
			if (this.session) this.closeSession();
			this.listeners.clear();
			this.disposed = true;
		}
		closeSession() {
			var _a, _b;
			const session = this.session;
			if (!session) return;
			this.session = null;
			session.stopEditingListener();
			(_b = (_a = session.preview).exitEditing) === null || _b === void 0 || _b.call(_a);
			this.authoring.removePreview([session.previewId]);
			observePromise(Promise.resolve(session.visibility.dispose()), (error) => {
				this.host.reportWarning(error, "Text Annotation preview visibility cleanup failed.");
			});
			this.emitStatus();
		}
		emitStatus() {
			if (this.disposed || this.listeners.size === 0) return;
			const status = Object.freeze({
				configuration: this.getConfiguration(),
				editing: this.getEditingSession()
			});
			for (const listener of [...this.listeners]) try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "A Text Annotation status listener failed.");
			}
		}
		assertImageLoaded() {
			if (!this.host.isImageLoaded()) throw new AnnotationValidationError("Text Annotation requires a loaded image.");
		}
		assertActive(operation) {
			if (this.disposed) throw new AnnotationValidationError(`Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/plugins/annotation-text/index.js
	const TEXT_TOOL_ID$1 = "annotation:text";
	const textAnnotationPluginRef = definePluginRef("annotation:text", "1.0.0");
	function textAnnotationPlugin(options = {}) {
		const initialConfiguration = resolveTextConfiguration(options);
		let controller = null;
		return definePlugin({
			ref: textAnnotationPluginRef,
			manifest: {
				id: textAnnotationPluginRef.id,
				version: "1.0.0",
				apiVersion: textAnnotationPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins: [annotationFoundationRef],
				requires: [
					{
						token: ANNOTATION_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: ANNOTATION_AUTHORING_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_INFO_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:objects"]
			},
			setupMode: "sync",
			setup(context) {
				const annotations = context.capabilities.require(ANNOTATION_CAPABILITY);
				const authoring = context.capabilities.require(ANNOTATION_AUTHORING_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabric = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const image = context.capabilities.require(BASE_IMAGE_INFO_CAPABILITY);
				controller = new TextAnnotationController(Object.freeze({
					...diagnostics,
					...fabric,
					...image
				}), annotations, authoring, initialConfiguration);
				context.disposables.add(authoring.registerFeature(controller.featureDefinition()));
				for (const operationId of [
					"annotation-text:create",
					"annotation-text:update",
					"annotation-text:commit-edit"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				}));
				for (const operationId of [
					"annotation-text:enter",
					"annotation-text:exit",
					"annotation-text:begin-edit",
					"annotation-text:cancel-edit",
					"annotation-text:configure"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: OVERLAY_AUTHORING_SESSION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				}));
				context.disposables.add(context.tools.register({
					id: TEXT_TOOL_ID$1,
					enter: () => void 0,
					exit: () => controller === null || controller === void 0 ? void 0 : controller.cancelEditing(),
					canRunOperation: (operationId) => operationId.startsWith("annotation-text:") || operationId.startsWith("annotation:") || operationId.endsWith(":enter") || operationId === coreOperationIds.loadImage || operationId === coreOperationIds.commitLoadImage || operationId === coreOperationIds.loadState || operationId === coreOperationIds.export
				}));
				context.disposables.add(annotations.subscribe((status) => {
					const session = controller === null || controller === void 0 ? void 0 : controller.getEditingSession();
					if (!session || status.annotations.some((annotation) => annotation.id === session.annotationId)) return;
					if (context.tools.getActiveToolId() === TEXT_TOOL_ID$1) observePromise(context.tools.exit("operation"), (error) => {
						diagnostics.reportWarning(error, "Text Annotation tool cleanup after target removal failed.");
					});
					else controller === null || controller === void 0 || controller.cancelEditing();
				}));
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(textAnnotationPluginRef.id);
					return controller;
				};
				return Object.freeze({
					enter: () => context.operations.run("annotation-text:enter", void 0, async () => {
						requireController().enter();
						await context.tools.enter(TEXT_TOOL_ID$1);
					}),
					exit: () => {
						if (context.tools.getActiveToolId() !== TEXT_TOOL_ID$1) return Promise.resolve();
						return context.operations.run("annotation-text:exit", void 0, () => context.tools.exit("requested"));
					},
					create: (createOptions) => requireController().create(createOptions),
					beginEditing: (id) => context.operations.run("annotation-text:begin-edit", id, async (value) => {
						await context.tools.enter(TEXT_TOOL_ID$1);
						try {
							await requireController().beginEditing(value);
						} catch (error) {
							await context.tools.exit("operation");
							throw error;
						}
					}),
					commitEditing: async () => {
						await requireController().commitEditing();
						if (context.tools.getActiveToolId() === TEXT_TOOL_ID$1) await context.tools.exit("operation");
					},
					cancelEditing: () => context.operations.run("annotation-text:cancel-edit", void 0, async () => {
						requireController().cancelEditing();
						if (context.tools.getActiveToolId() === TEXT_TOOL_ID$1) await context.tools.exit("requested");
					}),
					update: (id, patch) => requireController().update(id, patch),
					configure: (patch) => context.operations.run("annotation-text:configure", patch, (value) => requireController().configure(value)),
					getConfiguration: () => requireController().getConfiguration(),
					getEditingSession: () => requireController().getEditingSession(),
					subscribe: (listener) => requireController().subscribe(listener)
				});
			},
			onImageCleared(context) {
				if (context.tools.getActiveToolId() === TEXT_TOOL_ID$1) return context.tools.exit("operation");
				controller === null || controller === void 0 || controller.closeForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/annotation-shape/shape-controller.js
	const SHAPE_ANNOTATION_KIND = "annotation:shape";
	const SHAPE_PLUGIN_ID = "annotation:shape";
	const MAX_COORDINATE = 1e7;
	const MAX_SHAPE_OBJECT_BYTES = 262144;
	const MIN_GEOMETRY_SIZE = .5;
	function isPlainRecord$2(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function finiteRange$1(value, label, minimum, maximum) {
		if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) throw new AnnotationValidationError(`${label} must be from ${minimum} to ${maximum}.`);
		return value;
	}
	function booleanValue$1(value, label) {
		if (typeof value !== "boolean") throw new AnnotationValidationError(`${label} must be boolean.`);
		return value;
	}
	function styleString$1(value, label, allowEmpty = false) {
		if (typeof value !== "string" || !allowEmpty && value.length === 0 || value.length > 128 || [...value].some((character) => character.charCodeAt(0) < 32)) throw new AnnotationValidationError(`${label} is invalid.`);
		return value;
	}
	function dashArray(value) {
		if (value === null) return null;
		const entries = Array.isArray(value) ? Array.from(value) : null;
		if (!entries || entries.length > 16 || entries.some((entry) => typeof entry !== "number" || !Number.isFinite(entry) || entry < 0 || entry > 1e3)) throw new AnnotationValidationError("Shape stroke dash array is invalid.");
		return Object.freeze(entries.map((entry) => finiteRange$1(entry, "Shape stroke dash entry", 0, 1e3)));
	}
	function shapeKind(value) {
		if (value === "rect" || value === "line" || value === "arrow") return value;
		throw new AnnotationValidationError("Shape kind is invalid.");
	}
	function point(value, label) {
		if (!isPlainRecord$2(value)) throw new AnnotationValidationError(`${label} is invalid.`);
		return Object.freeze({
			x: finiteRange$1(value.x, `${label} x`, -1e7, MAX_COORDINATE),
			y: finiteRange$1(value.y, `${label} y`, -1e7, MAX_COORDINATE)
		});
	}
	function normalizeShapeGeometry(value) {
		if (!isPlainRecord$2(value)) throw new AnnotationValidationError("Shape geometry must be a plain object.");
		const kind = shapeKind(value.kind);
		if (kind === "rect") return Object.freeze({
			kind,
			left: finiteRange$1(value.left, "Shape left", -1e7, MAX_COORDINATE),
			top: finiteRange$1(value.top, "Shape top", -1e7, MAX_COORDINATE),
			width: finiteRange$1(value.width, "Shape width", MIN_GEOMETRY_SIZE, MAX_COORDINATE),
			height: finiteRange$1(value.height, "Shape height", MIN_GEOMETRY_SIZE, MAX_COORDINATE)
		});
		const start = point(value.start, "Shape start point");
		const end = point(value.end, "Shape end point");
		if (Math.hypot(end.x - start.x, end.y - start.y) < MIN_GEOMETRY_SIZE) throw new AnnotationValidationError("Shape line and arrow endpoints must be distinct.");
		return Object.freeze({
			kind,
			start,
			end
		});
	}
	const defaultConfiguration = Object.freeze({
		stroke: "#111111",
		strokeWidth: 3,
		fill: "rgba(0,0,0,0)",
		opacity: 1,
		strokeDashArray: null,
		arrowHeadLength: 16,
		selectable: true,
		evented: true,
		bindToImageTransform: false,
		namePrefix: "Shape"
	});
	function resolveShapeConfiguration(value = {}, base = defaultConfiguration) {
		if (!isPlainRecord$2(value)) throw new AnnotationValidationError("Shape configuration must be a plain object.");
		const allowed = new Set(Object.keys(defaultConfiguration));
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Shape configuration contains unknown keys.");
		const merged = {
			...base,
			...value
		};
		return Object.freeze({
			stroke: styleString$1(merged.stroke, "Shape stroke"),
			strokeWidth: finiteRange$1(merged.strokeWidth, "Shape stroke width", .1, 1e3),
			fill: styleString$1(merged.fill, "Shape fill", true),
			opacity: finiteRange$1(merged.opacity, "Shape opacity", 0, 1),
			strokeDashArray: dashArray(merged.strokeDashArray),
			arrowHeadLength: finiteRange$1(merged.arrowHeadLength, "Arrow head length", 1, 1e3),
			selectable: booleanValue$1(merged.selectable, "Shape selectable"),
			evented: booleanValue$1(merged.evented, "Shape evented"),
			bindToImageTransform: booleanValue$1(merged.bindToImageTransform, "Shape transform binding"),
			namePrefix: styleString$1(merged.namePrefix, "Shape name prefix")
		});
	}
	function normalizeFeatureUpdate(value) {
		if (!isPlainRecord$2(value)) throw new AnnotationValidationError("Shape update must be a plain object.");
		const allowed = /* @__PURE__ */ new Set([
			"stroke",
			"strokeWidth",
			"fill",
			"opacity",
			"strokeDashArray"
		]);
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Shape update contains unknown keys.");
		return Object.freeze({
			...value.stroke !== void 0 ? { stroke: styleString$1(value.stroke, "Shape stroke") } : {},
			...value.strokeWidth !== void 0 ? { strokeWidth: finiteRange$1(value.strokeWidth, "Shape stroke width", .1, 1e3) } : {},
			...value.fill !== void 0 ? { fill: styleString$1(value.fill, "Shape fill", true) } : {},
			...value.opacity !== void 0 ? { opacity: finiteRange$1(value.opacity, "Shape opacity", 0, 1) } : {},
			...value.strokeDashArray !== void 0 ? { strokeDashArray: dashArray(value.strokeDashArray) } : {}
		});
	}
	function sharedUpdate(value) {
		return Object.freeze({
			...value.name !== void 0 ? { name: value.name } : {},
			...value.metadata !== void 0 ? { metadata: value.metadata } : {},
			...value.hidden !== void 0 ? { hidden: value.hidden } : {},
			...value.locked !== void 0 ? { locked: value.locked } : {}
		});
	}
	function buildArrowPath(geometry, headLength) {
		const angle = Math.atan2(geometry.end.y - geometry.start.y, geometry.end.x - geometry.start.x);
		const wing = Math.PI / 7;
		const first = {
			x: geometry.end.x - headLength * Math.cos(angle - wing),
			y: geometry.end.y - headLength * Math.sin(angle - wing)
		};
		const second = {
			x: geometry.end.x - headLength * Math.cos(angle + wing),
			y: geometry.end.y - headLength * Math.sin(angle + wing)
		};
		return `M ${geometry.start.x} ${geometry.start.y} L ${geometry.end.x} ${geometry.end.y} M ${geometry.end.x} ${geometry.end.y} L ${first.x} ${first.y} M ${geometry.end.x} ${geometry.end.y} L ${second.x} ${second.y}`;
	}
	function isStatePoint$1(value) {
		return isPlainRecord$2(value) && typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y);
	}
	function isShapeStateGeometry(value) {
		if (!isPlainRecord$2(value)) return false;
		if (value.kind === "rect") return isOverlayStateBoundsGeometry(value.bounds);
		return (value.kind === "line" || value.kind === "arrow") && isStatePoint$1(value.start) && isStatePoint$1(value.end);
	}
	function isShapeStateData(value) {
		if (!isPlainRecord$2(value) || value.version !== 1) return false;
		try {
			styleString$1(value.stroke, "Shape stroke");
			finiteRange$1(value.strokeWidth, "Shape stroke width ratio", 1e-7, 100);
			styleString$1(value.fill, "Shape fill", true);
			finiteRange$1(value.opacity, "Shape opacity", 0, 1);
			dashArray(value.strokeDashArray);
			finiteRange$1(value.arrowHeadLength, "Arrow head ratio", 1e-7, 100);
			return Object.keys(value).every((key) => [
				"version",
				"stroke",
				"strokeWidth",
				"fill",
				"opacity",
				"strokeDashArray",
				"arrowHeadLength"
			].includes(key));
		} catch {
			return false;
		}
	}
	function isSerializedShape(value) {
		if (!isPlainRecord$2(value)) return false;
		try {
			const objectDescriptor = Object.getOwnPropertyDescriptor(value, "object");
			if (!objectDescriptor || !("value" in objectDescriptor)) return false;
			const serializedObject = objectDescriptor.value;
			if (value.version !== 1 || !isPlainRecord$2(serializedObject) || !isSafeSerializedFabricObject(serializedObject, { rootTypes: [
				"rect",
				"line",
				"polyline",
				"path"
			] })) return false;
			const geometry = normalizeShapeGeometry(value.geometry);
			if (value.arrowHeadLength !== void 0) finiteRange$1(value.arrowHeadLength, "Arrow head length", 1, 1e3);
			const bytes = new TextEncoder().encode(JSON.stringify(serializedObject)).byteLength;
			const type = typeof serializedObject.type === "string" ? serializedObject.type.toLowerCase() : "";
			return bytes <= MAX_SHAPE_OBJECT_BYTES && geometry.kind === value.shapeKind && (geometry.kind === "rect" && type === "rect" || geometry.kind === "line" && (type === "line" || type === "polyline") || geometry.kind === "arrow" && type === "path");
		} catch {
			return false;
		}
	}
	var ShapeAnnotationController = class {
		constructor(host, authoring, options) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "authoring", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: authoring
			});
			Object.defineProperty(this, "configuration", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "session", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "nameSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "previewSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.configuration = resolveShapeConfiguration(options);
		}
		featureDefinition() {
			return Object.freeze({
				kind: SHAPE_ANNOTATION_KIND,
				ownerPluginId: SHAPE_PLUGIN_ID,
				classify: (object) => {
					const shape = object;
					return shape.editorShapeKind === "rect" && object instanceof this.host.fabric.Rect || shape.editorShapeKind === "line" && object.isType("Line", "line", "Polyline", "polyline") || shape.editorShapeKind === "arrow" && object instanceof this.host.fabric.Path;
				},
				codec: {
					type: "annotation:shape-object",
					version: "1.0.0",
					serialize: (object) => {
						var _a;
						const shape = object;
						return Object.freeze({
							version: 1,
							shapeKind: shape.editorShapeKind,
							geometry: shape.editorShapeGeometry,
							arrowHeadLength: (_a = shape.editorArrowHeadLength) !== null && _a !== void 0 ? _a : this.configuration.arrowHeadLength,
							object: object.toObject()
						});
					},
					validate: isSerializedShape,
					deserialize: async (value, context) => {
						var _a;
						if (!isSerializedShape(value)) throw new AnnotationValidationError("Serialized Shape data is malformed.");
						const object = (await context.fabric.util.enlivenObjects([value.object]))[0];
						if (!object) throw new AnnotationValidationError("Fabric did not restore a Shape.");
						object.editorShapeKind = value.shapeKind;
						object.editorShapeGeometry = normalizeShapeGeometry(value.geometry);
						object.editorArrowHeadLength = (_a = value.arrowHeadLength) !== null && _a !== void 0 ? _a : this.configuration.arrowHeadLength;
						return object;
					}
				},
				stateCodec: {
					type: "annotation:shape",
					version: "1.0.0",
					serialize: (object, context) => {
						var _a;
						const shape = object;
						const geometry = normalizeShapeGeometry(shape.editorShapeGeometry);
						const stateGeometry = geometry.kind === "rect" ? Object.freeze({
							kind: "rect",
							bounds: captureOverlayStateBounds(object, context)
						}) : Object.freeze({
							kind: geometry.kind,
							start: Object.freeze(context.toImageNormalized(objectPointToCanvas(object, geometry.start))),
							end: Object.freeze(context.toImageNormalized(objectPointToCanvas(object, geometry.end)))
						});
						const strokeDashArray = Array.isArray(object.strokeDashArray) ? Object.freeze(object.strokeDashArray.map((entry) => context.toImageNormalizedScalar(entry))) : null;
						return Object.freeze({
							geometry: stateGeometry,
							data: Object.freeze({
								version: 1,
								stroke: typeof object.stroke === "string" ? object.stroke : "#111111",
								strokeWidth: context.toImageNormalizedScalar(Number(object.strokeWidth) || .1),
								fill: typeof object.fill === "string" ? object.fill : "",
								opacity: Number.isFinite(object.opacity) ? object.opacity : 1,
								strokeDashArray,
								arrowHeadLength: context.toImageNormalizedScalar((_a = shape.editorArrowHeadLength) !== null && _a !== void 0 ? _a : this.configuration.arrowHeadLength)
							})
						});
					},
					validate: (value) => isShapeStateGeometry(value.geometry) && isShapeStateData(value.data),
					deserialize: (value, context) => {
						if (!isShapeStateGeometry(value.geometry) || !isShapeStateData(value.data)) throw new AnnotationValidationError("Serialized Shape Annotation State data is malformed.");
						const data = value.data;
						const common = {
							stroke: data.stroke,
							strokeWidth: context.toCanvasScalar(data.strokeWidth),
							fill: data.fill,
							opacity: data.opacity,
							strokeDashArray: data.strokeDashArray ? data.strokeDashArray.map((entry) => context.toCanvasScalar(entry)) : null,
							arrowHeadLength: context.toCanvasScalar(data.arrowHeadLength)
						};
						if (value.geometry.kind === "rect") {
							const geometry = {
								kind: "rect",
								left: 0,
								top: 0,
								width: 1,
								height: 1
							};
							const object = this.createObject(geometry, {
								geometry,
								...common
							});
							restoreOverlayStateBounds(object, value.geometry.bounds, context, this.host.fabric);
							return object;
						}
						const geometry = {
							kind: value.geometry.kind,
							start: context.toCanvasPoint(value.geometry.start),
							end: context.toCanvasPoint(value.geometry.end)
						};
						return this.createObject(geometry, {
							geometry,
							...common
						});
					}
				},
				normalizeUpdate: normalizeFeatureUpdate,
				hasUpdate: (object, patch) => Object.entries(patch).some(([key, value]) => {
					const current = Reflect.get(object, key);
					return Array.isArray(value) ? JSON.stringify(current) !== JSON.stringify(value) : !Object.is(current, value);
				}),
				applyUpdate: (object, patch) => {
					object.set({
						...patch,
						...patch.strokeDashArray ? { strokeDashArray: [...patch.strokeDashArray] } : {}
					});
					object.setCoords();
				},
				bindToImageTransform: () => this.configuration.bindToImageTransform
			});
		}
		enter(options) {
			this.assertActive("enter Shape");
			this.assertImageLoaded();
			if (this.session) throw new AnnotationValidationError("A Shape session is already active.");
			if (!isPlainRecord$2(options)) throw new AnnotationValidationError("Shape session options must be a plain object.");
			shapeKind(options.kind);
			this.resolveStyle(options);
			this.session = {
				options: Object.freeze({ ...options }),
				geometry: null,
				previewId: null
			};
		}
		updatePreview(geometryInput) {
			const session = this.requireSession("update Shape preview");
			const geometry = normalizeShapeGeometry(geometryInput);
			if (geometry.kind !== session.options.kind) throw new AnnotationValidationError("Shape preview kind does not match the session.");
			this.replaceSessionPreview(session, geometry);
		}
		replaceSessionPreview(session, geometry) {
			const preview = this.createObject(geometry, session.options);
			const previewId = `annotation-shape:preview:${++this.previewSequence}`;
			this.authoring.replacePreview(session.previewId ? [session.previewId] : [], {
				id: previewId,
				ownerKind: SHAPE_ANNOTATION_KIND,
				object: preview
			});
			session.geometry = geometry;
			session.previewId = previewId;
		}
		async commit() {
			const session = this.requireSession("commit Shape");
			if (!session.geometry) throw new AnnotationValidationError("Shape commit requires preview geometry.");
			const definition = {
				...session.options,
				geometry: session.geometry
			};
			try {
				const id = await this.createDefinition(definition, "annotation-shape:commit");
				this.closeSession();
				return id;
			} catch (error) {
				if (this.session === session) this.replaceSessionPreview(session, definition.geometry);
				throw error;
			}
		}
		cancel() {
			this.assertActive("cancel Shape");
			if (this.session) this.closeSession();
		}
		create(definition) {
			return this.createDefinition(definition, "annotation-shape:create");
		}
		createDefinition(definition, operationId) {
			var _a;
			this.assertActive("create Shape");
			this.assertImageLoaded();
			if (!isPlainRecord$2(definition)) return Promise.reject(new AnnotationValidationError("Shape definition must be a plain object."));
			const geometry = normalizeShapeGeometry(definition.geometry);
			const object = this.createObject(geometry, definition);
			return this.authoring.create({
				kind: SHAPE_ANNOTATION_KIND,
				object,
				name: (_a = definition.name) !== null && _a !== void 0 ? _a : `${this.configuration.namePrefix} ${++this.nameSequence}`,
				...definition.metadata === void 0 ? {} : { metadata: definition.metadata },
				...definition.hidden === void 0 ? {} : { hidden: definition.hidden },
				...definition.locked === void 0 ? {} : { locked: definition.locked },
				...definition.select === void 0 ? {} : { select: definition.select },
				operationId
			});
		}
		update(id, patch) {
			this.assertActive("update Shape");
			if (!isPlainRecord$2(patch)) return Promise.reject(new AnnotationValidationError("Shape update must be an object."));
			const featurePatch = normalizeFeatureUpdate({
				...patch.stroke !== void 0 ? { stroke: patch.stroke } : {},
				...patch.strokeWidth !== void 0 ? { strokeWidth: patch.strokeWidth } : {},
				...patch.fill !== void 0 ? { fill: patch.fill } : {},
				...patch.opacity !== void 0 ? { opacity: patch.opacity } : {},
				...patch.strokeDashArray !== void 0 ? { strokeDashArray: patch.strokeDashArray } : {}
			});
			return this.authoring.updateFeature({
				id,
				kind: SHAPE_ANNOTATION_KIND,
				patch: featurePatch,
				shared: sharedUpdate(patch),
				operationId: "annotation-shape:update"
			});
		}
		configure(patch) {
			this.assertActive("configure Shape");
			this.configuration = resolveShapeConfiguration(patch, this.configuration);
			const session = this.session;
			if (!session) return;
			const sessionPatch = {
				...patch.stroke !== void 0 ? { stroke: this.configuration.stroke } : {},
				...patch.strokeWidth !== void 0 ? { strokeWidth: this.configuration.strokeWidth } : {},
				...patch.fill !== void 0 ? { fill: this.configuration.fill } : {},
				...patch.opacity !== void 0 ? { opacity: this.configuration.opacity } : {},
				...patch.strokeDashArray !== void 0 ? { strokeDashArray: this.configuration.strokeDashArray } : {},
				...patch.arrowHeadLength !== void 0 ? { arrowHeadLength: this.configuration.arrowHeadLength } : {},
				...patch.selectable !== void 0 ? { selectable: this.configuration.selectable } : {},
				...patch.evented !== void 0 ? { evented: this.configuration.evented } : {}
			};
			if (Object.keys(sessionPatch).length === 0) return;
			session.options = Object.freeze({
				...session.options,
				...sessionPatch
			});
			if (session.geometry) this.replaceSessionPreview(session, session.geometry);
		}
		getConfiguration() {
			this.assertActive("read Shape configuration");
			return Object.freeze({
				...this.configuration,
				strokeDashArray: this.configuration.strokeDashArray ? Object.freeze([...this.configuration.strokeDashArray]) : null
			});
		}
		getSession() {
			this.assertActive("read Shape session");
			return this.session ? Object.freeze({
				kind: this.session.options.kind,
				geometry: this.session.geometry,
				options: Object.freeze({
					...this.session.options,
					...this.session.options.strokeDashArray ? { strokeDashArray: Object.freeze([...this.session.options.strokeDashArray]) } : {}
				})
			}) : null;
		}
		closeForImage() {
			if (this.session) this.closeSession();
		}
		dispose() {
			if (this.disposed) return;
			if (this.session) this.closeSession();
			this.disposed = true;
		}
		createObject(geometry, style) {
			const resolved = this.resolveStyle(style);
			const common = {
				stroke: resolved.stroke,
				strokeWidth: resolved.strokeWidth,
				fill: resolved.fill,
				opacity: resolved.opacity,
				strokeDashArray: resolved.strokeDashArray ? [...resolved.strokeDashArray] : null,
				selectable: resolved.selectable,
				evented: resolved.evented,
				strokeLineCap: "round",
				strokeLineJoin: "round",
				objectCaching: false
			};
			let object;
			if (geometry.kind === "rect") object = new this.host.fabric.Rect({
				...common,
				left: geometry.left,
				top: geometry.top,
				width: geometry.width,
				height: geometry.height,
				originX: "left",
				originY: "top"
			});
			else if (geometry.kind === "line") object = new this.host.fabric.Polyline([{
				x: geometry.start.x,
				y: geometry.start.y
			}, {
				x: geometry.end.x,
				y: geometry.end.y
			}], common);
			else object = new this.host.fabric.Path(buildArrowPath(geometry, resolved.arrowHeadLength), common);
			object.editorShapeKind = geometry.kind;
			object.editorShapeGeometry = geometry;
			object.editorArrowHeadLength = resolved.arrowHeadLength;
			return object;
		}
		resolveStyle(value) {
			var _a, _b, _c, _d, _e, _f, _g;
			return resolveShapeConfiguration({
				stroke: (_a = value.stroke) !== null && _a !== void 0 ? _a : this.configuration.stroke,
				strokeWidth: (_b = value.strokeWidth) !== null && _b !== void 0 ? _b : this.configuration.strokeWidth,
				fill: (_c = value.fill) !== null && _c !== void 0 ? _c : this.configuration.fill,
				opacity: (_d = value.opacity) !== null && _d !== void 0 ? _d : this.configuration.opacity,
				strokeDashArray: value.strokeDashArray === void 0 ? this.configuration.strokeDashArray : value.strokeDashArray,
				arrowHeadLength: (_e = value.arrowHeadLength) !== null && _e !== void 0 ? _e : this.configuration.arrowHeadLength,
				selectable: (_f = value.selectable) !== null && _f !== void 0 ? _f : this.configuration.selectable,
				evented: (_g = value.evented) !== null && _g !== void 0 ? _g : this.configuration.evented,
				bindToImageTransform: this.configuration.bindToImageTransform,
				namePrefix: this.configuration.namePrefix
			});
		}
		closeSession() {
			const session = this.session;
			if (!session) return;
			this.session = null;
			if (session.previewId) this.authoring.removePreview([session.previewId]);
		}
		requireSession(operation) {
			this.assertActive(operation);
			if (!this.session) throw new AnnotationValidationError(`Cannot ${operation} without a Shape session.`);
			return this.session;
		}
		assertImageLoaded() {
			if (!this.host.isImageLoaded()) throw new AnnotationValidationError("Shape Annotation requires a loaded image.");
		}
		assertActive(operation) {
			if (this.disposed) throw new AnnotationValidationError(`Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/plugins/annotation-shape/index.js
	const SHAPE_TOOL_ID$1 = "annotation:shape";
	const shapeAnnotationPluginRef = definePluginRef("annotation:shape", "1.0.0");
	function shapeAnnotationPlugin(options = {}) {
		const initialConfiguration = resolveShapeConfiguration(options);
		let controller = null;
		return definePlugin({
			ref: shapeAnnotationPluginRef,
			manifest: {
				id: shapeAnnotationPluginRef.id,
				version: "1.0.0",
				apiVersion: shapeAnnotationPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins: [annotationFoundationRef],
				requires: [
					{
						token: ANNOTATION_AUTHORING_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_INFO_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:objects"]
			},
			setupMode: "sync",
			setup(context) {
				const authoring = context.capabilities.require(ANNOTATION_AUTHORING_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabric = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const image = context.capabilities.require(BASE_IMAGE_INFO_CAPABILITY);
				controller = new ShapeAnnotationController(Object.freeze({
					...diagnostics,
					...fabric,
					...image
				}), authoring, initialConfiguration);
				context.disposables.add(authoring.registerFeature(controller.featureDefinition()));
				for (const operationId of [
					"annotation-shape:create",
					"annotation-shape:update",
					"annotation-shape:commit"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				}));
				for (const operationId of [
					"annotation-shape:enter",
					"annotation-shape:update-preview",
					"annotation-shape:cancel",
					"annotation-shape:configure"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: OVERLAY_AUTHORING_SESSION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				}));
				context.disposables.add(context.tools.register({
					id: SHAPE_TOOL_ID$1,
					enter: () => void 0,
					exit: () => controller === null || controller === void 0 ? void 0 : controller.cancel(),
					canRunOperation: (operationId) => operationId.startsWith("annotation-shape:") || operationId.startsWith("annotation:") || operationId.endsWith(":enter") || operationId === coreOperationIds.loadImage || operationId === coreOperationIds.commitLoadImage || operationId === coreOperationIds.loadState || operationId === coreOperationIds.export
				}));
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(shapeAnnotationPluginRef.id);
					return controller;
				};
				return Object.freeze({
					enter: (enterOptions) => context.operations.run("annotation-shape:enter", enterOptions, async (value) => {
						await context.tools.enter(SHAPE_TOOL_ID$1);
						try {
							requireController().enter(value);
						} catch (error) {
							await context.tools.exit("operation");
							throw error;
						}
					}),
					updatePreview: (geometry) => context.operations.run("annotation-shape:update-preview", geometry, (value) => requireController().updatePreview(value)),
					commit: async () => {
						const id = await requireController().commit();
						if (context.tools.getActiveToolId() === SHAPE_TOOL_ID$1) await context.tools.exit("operation");
						return id;
					},
					cancel: () => context.operations.run("annotation-shape:cancel", void 0, async () => {
						requireController().cancel();
						if (context.tools.getActiveToolId() === SHAPE_TOOL_ID$1) await context.tools.exit("requested");
					}),
					create: async (definition) => requireController().create(definition),
					update: async (id, patch) => requireController().update(id, patch),
					configure: (patch) => context.operations.run("annotation-shape:configure", patch, (value) => requireController().configure(value)),
					getConfiguration: () => requireController().getConfiguration(),
					getSession: () => requireController().getSession()
				});
			},
			onImageCleared(context) {
				if (context.tools.getActiveToolId() === SHAPE_TOOL_ID$1) return context.tools.exit("operation");
				controller === null || controller === void 0 || controller.closeForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/annotation-draw/draw-path.js
	const MAX_DRAW_COORDINATE = 1e7;
	function normalizeDrawPoint(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) throw new TypeError("Draw point must be an object.");
		const point = value;
		if (typeof point.x !== "number" || typeof point.y !== "number" || !Number.isFinite(point.x) || !Number.isFinite(point.y) || Math.abs(point.x) > 1e7 || Math.abs(point.y) > 1e7) throw new TypeError("Draw point coordinates must be finite and bounded.");
		return Object.freeze({
			x: point.x,
			y: point.y
		});
	}
	function appendInterpolatedPoints(target, point, spacing, maximumCount) {
		const previous = target[target.length - 1];
		if (!previous) {
			target.push(point);
			return;
		}
		const distance = Math.hypot(point.x - previous.x, point.y - previous.y);
		if (distance === 0) return;
		const steps = Math.max(1, Math.ceil(distance / spacing));
		if (target.length + steps > maximumCount) throw new RangeError(`Draw stroke exceeds the ${maximumCount}-point limit.`);
		for (let index = 1; index <= steps; index += 1) {
			const ratio = index / steps;
			target.push(Object.freeze({
				x: previous.x + (point.x - previous.x) * ratio,
				y: previous.y + (point.y - previous.y) * ratio
			}));
		}
	}
	function buildCurvedDrawPath(points) {
		const first = points[0];
		if (!first) return "";
		if (points.length === 1) return `M ${first.x} ${first.y} L ${first.x} ${first.y}`;
		if (points.length === 2) {
			const second = points[1];
			return `M ${first.x} ${first.y} L ${second.x} ${second.y}`;
		}
		const commands = [`M ${first.x} ${first.y}`];
		for (let index = 1; index < points.length - 1; index += 1) {
			const control = points[index];
			const next = points[index + 1];
			const midpoint = {
				x: (control.x + next.x) / 2,
				y: (control.y + next.y) / 2
			};
			commands.push(`Q ${control.x} ${control.y} ${midpoint.x} ${midpoint.y}`);
		}
		const penultimate = points[points.length - 2];
		const last = points[points.length - 1];
		commands.push(`Q ${penultimate.x} ${penultimate.y} ${last.x} ${last.y}`);
		return commands.join(" ");
	}
	function transformPathPoint(object, point) {
		var _a;
		const offset = (_a = object.pathOffset) !== null && _a !== void 0 ? _a : {
			x: 0,
			y: 0
		};
		const localX = point.x - (Number(offset.x) || 0);
		const localY = point.y - (Number(offset.y) || 0);
		const [a = 1, b = 0, c = 0, d = 1, e = 0, f = 0] = object.calcTransformMatrix();
		return {
			x: a * localX + c * localY + e,
			y: b * localX + d * localY + f
		};
	}
	function distanceToSegment(point, start, end) {
		const dx = end.x - start.x;
		const dy = end.y - start.y;
		const lengthSquared = dx * dx + dy * dy;
		if (lengthSquared === 0) return Math.hypot(point.x - start.x, point.y - start.y);
		const ratio = Math.max(0, Math.min(1, ((point.x - start.x) * dx + (point.y - start.y) * dy) / lengthSquared));
		return Math.hypot(point.x - (start.x + ratio * dx), point.y - (start.y + ratio * dy));
	}
	function drawPathIntersects(object, eraserPoints, eraserRadius) {
		var _a;
		const points = object.editorDrawPoints;
		if (!points || points.length < 2 || eraserPoints.length === 0) return false;
		const bounds = object.getBoundingRect();
		const scale = (_a = object.getObjectScaling) === null || _a === void 0 ? void 0 : _a.call(object);
		const hitRadius = eraserRadius + (Number(object.strokeWidth) || 0) * Math.max(Math.abs(Number(scale === null || scale === void 0 ? void 0 : scale.x) || Number(object.scaleX) || 1), Math.abs(Number(scale === null || scale === void 0 ? void 0 : scale.y) || Number(object.scaleY) || 1)) / 2;
		if (!eraserPoints.some((point) => point.x >= bounds.left - hitRadius && point.x <= bounds.left + bounds.width + hitRadius && point.y >= bounds.top - hitRadius && point.y <= bounds.top + bounds.height + hitRadius)) return false;
		const transformed = points.map((point) => transformPathPoint(object, point));
		for (const eraserPoint of eraserPoints) for (let index = 1; index < transformed.length; index += 1) if (distanceToSegment(eraserPoint, transformed[index - 1], transformed[index]) <= hitRadius) return true;
		return false;
	}

// dist/esm/plugins/annotation-draw/draw-controller.js
	const DRAW_ANNOTATION_KIND = "annotation:draw";
	const DRAW_PLUGIN_ID = "annotation:draw";
	const MAX_DRAW_OBJECT_BYTES = 524288;
	function isPlainRecord$1(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function finiteRange(value, label, minimum, maximum) {
		if (typeof value !== "number" || !Number.isFinite(value) || value < minimum || value > maximum) throw new AnnotationValidationError(`${label} must be from ${minimum} to ${maximum}.`);
		return value;
	}
	function integerRange(value, label, minimum, maximum) {
		if (!Number.isSafeInteger(value) || Number(value) < minimum || Number(value) > maximum) throw new AnnotationValidationError(`${label} must be an integer from ${minimum} to ${maximum}.`);
		return Number(value);
	}
	function booleanValue(value, label) {
		if (typeof value !== "boolean") throw new AnnotationValidationError(`${label} must be boolean.`);
		return value;
	}
	function styleString(value, label, allowEmpty = false) {
		if (typeof value !== "string" || !allowEmpty && value.length === 0 || value.length > 128 || [...value].some((character) => character.charCodeAt(0) < 32)) throw new AnnotationValidationError(`${label} is invalid.`);
		return value;
	}
	function lineCap(value) {
		if (value === "butt" || value === "round" || value === "square") return value;
		throw new AnnotationValidationError("Draw line cap is invalid.");
	}
	function lineJoin(value) {
		if (value === "bevel" || value === "round" || value === "miter") return value;
		throw new AnnotationValidationError("Draw line join is invalid.");
	}
	function subMode(value) {
		if (value === "brush" || value === "erase") return value;
		throw new AnnotationValidationError("Draw sub-mode is invalid.");
	}
	const defaultBrush = Object.freeze({
		color: "#111111",
		width: 8,
		opacity: 1,
		lineCap: "round",
		lineJoin: "round",
		selectable: true,
		evented: true,
		bindToImageTransform: false,
		interpolationSpacing: 2,
		maxPointCount: 8192,
		namePrefix: "Draw"
	});
	const defaultEraser = Object.freeze({
		radius: 12,
		previewStroke: "#ffffff",
		previewStrokeWidth: 1,
		previewFill: "rgba(0,0,0,0.15)",
		interpolationSpacing: 4,
		maxPointCount: 8192
	});
	function resolveBrushConfiguration(value = {}, base = defaultBrush) {
		if (!isPlainRecord$1(value)) throw new AnnotationValidationError("Draw brush configuration must be a plain object.");
		const allowed = new Set(Object.keys(defaultBrush));
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Draw brush configuration contains unknown keys.");
		const merged = {
			...base,
			...value
		};
		return Object.freeze({
			color: styleString(merged.color, "Draw color"),
			width: finiteRange(merged.width, "Draw width", .1, 1e3),
			opacity: finiteRange(merged.opacity, "Draw opacity", 0, 1),
			lineCap: lineCap(merged.lineCap),
			lineJoin: lineJoin(merged.lineJoin),
			selectable: booleanValue(merged.selectable, "Draw selectable"),
			evented: booleanValue(merged.evented, "Draw evented"),
			bindToImageTransform: booleanValue(merged.bindToImageTransform, "Draw transform binding"),
			interpolationSpacing: finiteRange(merged.interpolationSpacing, "Draw interpolation spacing", .25, 1e3),
			maxPointCount: integerRange(merged.maxPointCount, "Draw point count limit", 2, 65536),
			namePrefix: styleString(merged.namePrefix, "Draw name prefix")
		});
	}
	function resolveEraserConfiguration(value = {}, base = defaultEraser) {
		if (!isPlainRecord$1(value)) throw new AnnotationValidationError("Eraser configuration must be a plain object.");
		const allowed = new Set(Object.keys(defaultEraser));
		if (Object.keys(value).some((key) => !allowed.has(key))) throw new AnnotationValidationError("Eraser configuration contains unknown keys.");
		const merged = {
			...base,
			...value
		};
		return Object.freeze({
			radius: finiteRange(merged.radius, "Eraser radius", .5, 2e3),
			previewStroke: styleString(merged.previewStroke, "Eraser preview stroke"),
			previewStrokeWidth: finiteRange(merged.previewStrokeWidth, "Eraser preview stroke width", 0, 100),
			previewFill: styleString(merged.previewFill, "Eraser preview fill", true),
			interpolationSpacing: finiteRange(merged.interpolationSpacing, "Eraser interpolation spacing", .25, 2e3),
			maxPointCount: integerRange(merged.maxPointCount, "Eraser point count limit", 2, 65536)
		});
	}
	function normalizePoints(value, maximumCount) {
		if (!Array.isArray(value) || value.length < 2 || value.length > maximumCount) throw new AnnotationValidationError("Draw path point data is invalid.");
		try {
			return Object.freeze(value.map(normalizeDrawPoint));
		} catch {
			throw new AnnotationValidationError("Draw path contains an invalid point.");
		}
	}
	function isSerializedDraw(value) {
		if (!isPlainRecord$1(value)) return false;
		try {
			const objectDescriptor = Object.getOwnPropertyDescriptor(value, "object");
			if (!objectDescriptor || !("value" in objectDescriptor)) return false;
			const serializedObject = objectDescriptor.value;
			if (value.version !== 1 || !isPlainRecord$1(serializedObject) || !isSafeSerializedFabricObject(serializedObject, { rootTypes: ["path"] })) return false;
			const points = normalizePoints(value.points, 65536);
			const bytes = new TextEncoder().encode(JSON.stringify(serializedObject)).byteLength;
			return points.length >= 2 && bytes <= MAX_DRAW_OBJECT_BYTES && typeof serializedObject.type === "string" && serializedObject.type.toLowerCase() === "path";
		} catch {
			return false;
		}
	}
	function isStatePoint(value) {
		return isPlainRecord$1(value) && typeof value.x === "number" && Number.isFinite(value.x) && typeof value.y === "number" && Number.isFinite(value.y);
	}
	function isDrawStateGeometry(value) {
		return isPlainRecord$1(value) && value.type === "path" && Array.isArray(value.points) && value.points.length >= 2 && value.points.length <= 65536 && value.points.every(isStatePoint);
	}
	function isDrawStateData(value) {
		if (!isPlainRecord$1(value) || value.version !== 1) return false;
		try {
			styleString(value.color, "Draw color");
			finiteRange(value.width, "Draw width ratio", 1e-7, 100);
			finiteRange(value.opacity, "Draw opacity", 0, 1);
			lineCap(value.lineCap);
			lineJoin(value.lineJoin);
			return Object.keys(value).every((key) => [
				"version",
				"color",
				"width",
				"opacity",
				"lineCap",
				"lineJoin"
			].includes(key));
		} catch {
			return false;
		}
	}
	var DrawAnnotationController = class {
		constructor(host, authoring, options) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "authoring", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: authoring
			});
			Object.defineProperty(this, "brush", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "eraser", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "session", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "previewSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "nameSequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "pendingPreview", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			if (!isPlainRecord$1(options)) throw new AnnotationValidationError("Draw options must be a plain object.");
			if (Object.keys(options).some((key) => key !== "brush" && key !== "eraser")) throw new AnnotationValidationError("Draw options contain unknown keys.");
			this.brush = resolveBrushConfiguration(options.brush);
			this.eraser = resolveEraserConfiguration(options.eraser);
		}
		featureDefinition() {
			return Object.freeze({
				kind: DRAW_ANNOTATION_KIND,
				ownerPluginId: DRAW_PLUGIN_ID,
				classify: (object) => object instanceof this.host.fabric.Path && Array.isArray(object.editorDrawPoints),
				codec: {
					type: "annotation:draw-path",
					version: "1.0.0",
					serialize: (object) => {
						return Object.freeze({
							version: 1,
							points: object.editorDrawPoints,
							object: object.toObject()
						});
					},
					validate: isSerializedDraw,
					deserialize: async (value, context) => {
						if (!isSerializedDraw(value)) throw new AnnotationValidationError("Serialized Draw data is malformed.");
						const object = (await context.fabric.util.enlivenObjects([value.object]))[0];
						if (!(object instanceof context.fabric.Path)) throw new AnnotationValidationError("Fabric did not restore a Draw path.");
						object.editorDrawPoints = normalizePoints(value.points, 65536);
						return object;
					}
				},
				stateCodec: {
					type: "annotation:draw",
					version: "1.0.0",
					serialize: (object, context) => {
						var _a, _b;
						const points = normalizePoints(object.editorDrawPoints, 65536).map((point) => Object.freeze(context.toImageNormalized(objectPointToCanvas(object, point))));
						return Object.freeze({
							geometry: Object.freeze({
								type: "path",
								points: Object.freeze(points)
							}),
							data: Object.freeze({
								version: 1,
								color: typeof object.stroke === "string" ? object.stroke : "#111111",
								width: context.toImageNormalizedScalar(Number(object.strokeWidth) || .1),
								opacity: Number.isFinite(object.opacity) ? object.opacity : 1,
								lineCap: (_a = object.strokeLineCap) !== null && _a !== void 0 ? _a : "round",
								lineJoin: (_b = object.strokeLineJoin) !== null && _b !== void 0 ? _b : "round"
							})
						});
					},
					validate: (value) => isDrawStateGeometry(value.geometry) && isDrawStateData(value.data),
					deserialize: (value, context) => {
						if (!isDrawStateGeometry(value.geometry) || !isDrawStateData(value.data)) throw new AnnotationValidationError("Serialized Draw Annotation State data is malformed.");
						const points = Object.freeze(value.geometry.points.map((point) => Object.freeze(context.toCanvasPoint(point))));
						const object = new this.host.fabric.Path(buildCurvedDrawPath(points), {
							fill: "",
							stroke: value.data.color,
							strokeWidth: context.toCanvasScalar(value.data.width),
							opacity: value.data.opacity,
							strokeLineCap: value.data.lineCap,
							strokeLineJoin: value.data.lineJoin,
							objectCaching: false
						});
						object.editorDrawPoints = points;
						return object;
					}
				},
				bindToImageTransform: () => this.brush.bindToImageTransform
			});
		}
		enter(options = {}) {
			var _a;
			this.assertActive("enter Draw");
			this.assertImageLoaded();
			if (this.session) throw new AnnotationValidationError("A Draw session is already active.");
			if (!isPlainRecord$1(options)) throw new AnnotationValidationError("Draw enter options must be a plain object.");
			if (Object.keys(options).some((key) => key !== "subMode")) throw new AnnotationValidationError("Draw enter options contain unknown keys.");
			this.session = {
				subMode: subMode((_a = options.subMode) !== null && _a !== void 0 ? _a : "brush"),
				points: [],
				previewId: null
			};
		}
		setSubMode(mode) {
			const session = this.requireSession("set Draw sub-mode");
			const normalized = subMode(mode);
			if (session.subMode === normalized) return;
			this.clearStroke(session);
			session.subMode = normalized;
		}
		beginStroke(value) {
			const session = this.requireSession("begin Draw stroke");
			if (session.points.length > 0) throw new AnnotationValidationError("A Draw stroke is already active.");
			let point;
			try {
				point = normalizeDrawPoint(value);
			} catch {
				throw new AnnotationValidationError("Draw point coordinates must be finite and bounded.");
			}
			session.points = [point];
			this.refreshPreview(session);
		}
		appendStroke(value) {
			const session = this.requireActiveStroke("append Draw stroke");
			let point;
			try {
				point = normalizeDrawPoint(value);
			} catch {
				throw new AnnotationValidationError("Draw point coordinates must be finite and bounded.");
			}
			const configuration = session.subMode === "brush" ? this.brush : this.eraser;
			try {
				appendInterpolatedPoints(session.points, point, configuration.interpolationSpacing, configuration.maxPointCount);
			} catch (error) {
				throw new AnnotationValidationError(error instanceof Error ? error.message : "Draw point limit was exceeded.");
			}
			this.schedulePreview(session);
		}
		async endStroke() {
			const session = this.requireActiveStroke("end Draw stroke");
			const points = Object.freeze([...session.points]);
			const mode = session.subMode;
			if (!this.isMeaningfulStroke(points)) {
				this.clearStroke(session);
				return null;
			}
			try {
				if (mode === "erase") {
					const ids = this.intersectedDrawIds(points);
					if (ids.length === 0) {
						this.clearStroke(session);
						return null;
					}
					await this.authoring.removeFeatures({
						ids,
						kind: DRAW_ANNOTATION_KIND,
						operationId: "annotation-draw:commit-erase"
					});
					this.clearStroke(session);
					return null;
				}
				const object = this.createPath(points);
				const id = await this.authoring.create({
					kind: DRAW_ANNOTATION_KIND,
					object,
					name: `${this.brush.namePrefix} ${++this.nameSequence}`,
					operationId: "annotation-draw:commit-stroke"
				});
				this.clearStroke(session);
				return id;
			} catch (error) {
				if (this.session === session) this.refreshPreview(session);
				throw error;
			}
		}
		cancelStroke() {
			const session = this.requireSession("cancel Draw stroke");
			this.clearStroke(session);
		}
		exit() {
			this.assertActive("exit Draw");
			if (!this.session) return;
			this.clearStroke(this.session);
			this.session = null;
		}
		configureBrush(patch) {
			var _a;
			this.assertActive("configure Draw brush");
			if ((_a = this.session) === null || _a === void 0 ? void 0 : _a.points.length) throw new AnnotationValidationError("Cancel the active Draw stroke before configuring it.");
			this.brush = resolveBrushConfiguration(patch, this.brush);
		}
		configureEraser(patch) {
			var _a;
			this.assertActive("configure Eraser");
			if ((_a = this.session) === null || _a === void 0 ? void 0 : _a.points.length) throw new AnnotationValidationError("Cancel the active Eraser stroke before configuring it.");
			this.eraser = resolveEraserConfiguration(patch, this.eraser);
		}
		getConfiguration() {
			this.assertActive("read Draw configuration");
			return Object.freeze({
				brush: this.brush,
				eraser: this.eraser
			});
		}
		getSession() {
			this.assertActive("read Draw session");
			return this.session ? Object.freeze({
				subMode: this.session.subMode,
				isStrokeActive: this.session.points.length > 0,
				pointCount: this.session.points.length
			}) : null;
		}
		closeForImage() {
			if (this.session) this.exit();
		}
		dispose() {
			if (this.disposed) return;
			if (this.session) this.exit();
			this.disposed = true;
		}
		createPath(points) {
			const object = new this.host.fabric.Path(buildCurvedDrawPath(points), {
				fill: "",
				stroke: this.brush.color,
				strokeWidth: this.brush.width,
				opacity: this.brush.opacity,
				strokeLineCap: this.brush.lineCap,
				strokeLineJoin: this.brush.lineJoin,
				selectable: this.brush.selectable,
				evented: this.brush.evented,
				objectCaching: false
			});
			object.editorDrawPoints = Object.freeze([...points]);
			return object;
		}
		schedulePreview(session) {
			var _a, _b;
			if (((_a = this.pendingPreview) === null || _a === void 0 ? void 0 : _a.session) === session) return;
			(_b = this.pendingPreview) === null || _b === void 0 || _b.cancel();
			let active = true;
			let handle = null;
			const pending = {
				session,
				cancel: () => {
					var _a;
					active = false;
					if (handle !== null) (_a = globalThis.cancelAnimationFrame) === null || _a === void 0 || _a.call(globalThis, handle);
				}
			};
			this.pendingPreview = pending;
			const render = () => {
				if (!active || this.pendingPreview !== pending) return;
				this.pendingPreview = null;
				if (this.session !== session || this.disposed || session.points.length === 0) return;
				try {
					this.refreshPreview(session);
				} catch (error) {
					this.host.reportWarning(error, "Draw preview could not be refreshed.");
				}
			};
			if (typeof globalThis.requestAnimationFrame === "function") handle = globalThis.requestAnimationFrame(render);
			else queueMicrotask(render);
		}
		refreshPreview(session) {
			let preview;
			if (session.subMode === "brush") preview = this.createPath(session.points);
			else {
				const point = session.points[session.points.length - 1];
				preview = new this.host.fabric.Circle({
					left: point.x,
					top: point.y,
					radius: this.eraser.radius,
					originX: "center",
					originY: "center",
					fill: this.eraser.previewFill,
					stroke: this.eraser.previewStroke,
					strokeWidth: this.eraser.previewStrokeWidth,
					objectCaching: false
				});
			}
			const previewId = `annotation-draw:preview:${++this.previewSequence}`;
			this.authoring.replacePreview(session.previewId ? [session.previewId] : [], {
				id: previewId,
				ownerKind: DRAW_ANNOTATION_KIND,
				object: preview
			});
			session.previewId = previewId;
		}
		intersectedDrawIds(points) {
			const ids = [];
			for (const object of this.authoring.listObjects(DRAW_ANNOTATION_KIND)) {
				const draw = object;
				if (draw.editorOverlayHidden || draw.editorOverlayLocked) continue;
				if (drawPathIntersects(draw, points, this.eraser.radius)) {
					const id = Reflect.get(draw, "editorOverlayId");
					if (typeof id === "string") ids.push(id);
				}
			}
			return Object.freeze(ids);
		}
		isMeaningfulStroke(points) {
			if (points.length < 2) return false;
			const first = points[0];
			return points.some((point) => Math.hypot(point.x - first.x, point.y - first.y) >= .5);
		}
		clearStroke(session) {
			var _a;
			if (((_a = this.pendingPreview) === null || _a === void 0 ? void 0 : _a.session) === session) {
				this.pendingPreview.cancel();
				this.pendingPreview = null;
			}
			if (session.previewId) this.authoring.removePreview([session.previewId]);
			session.previewId = null;
			session.points = [];
		}
		requireSession(operation) {
			this.assertActive(operation);
			if (!this.session) throw new AnnotationValidationError(`Cannot ${operation} without a Draw session.`);
			return this.session;
		}
		requireActiveStroke(operation) {
			const session = this.requireSession(operation);
			if (session.points.length === 0) throw new AnnotationValidationError(`Cannot ${operation} without an active stroke.`);
			return session;
		}
		assertImageLoaded() {
			if (!this.host.isImageLoaded()) throw new AnnotationValidationError("Draw Annotation requires a loaded image.");
		}
		assertActive(operation) {
			if (this.disposed) throw new AnnotationValidationError(`Cannot ${operation} after disposal.`);
		}
	};

// dist/esm/plugins/annotation-draw/index.js
	const DRAW_TOOL_ID$1 = "annotation:draw";
	const drawAnnotationPluginRef = definePluginRef("annotation:draw", "1.0.0");
	function drawAnnotationPlugin(options = {}) {
		const initialOptions = Object.freeze({
			brush: resolveBrushConfiguration(options.brush),
			eraser: resolveEraserConfiguration(options.eraser)
		});
		let controller = null;
		return definePlugin({
			ref: drawAnnotationPluginRef,
			manifest: {
				id: drawAnnotationPluginRef.id,
				version: "1.0.0",
				apiVersion: drawAnnotationPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins: [annotationFoundationRef],
				requires: [
					{
						token: ANNOTATION_AUTHORING_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: FABRIC_RUNTIME_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_INFO_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:objects"]
			},
			setupMode: "sync",
			setup(context) {
				const authoring = context.capabilities.require(ANNOTATION_AUTHORING_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				const fabric = context.capabilities.require(FABRIC_RUNTIME_CAPABILITY);
				const image = context.capabilities.require(BASE_IMAGE_INFO_CAPABILITY);
				controller = new DrawAnnotationController(Object.freeze({
					...diagnostics,
					...fabric,
					...image
				}), authoring, initialOptions);
				context.disposables.add(authoring.registerFeature(controller.featureDefinition()));
				for (const operationId of ["annotation-draw:commit-stroke", "annotation-draw:commit-erase"]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "reject"
				}));
				for (const operationId of [
					"annotation-draw:enter",
					"annotation-draw:set-sub-mode",
					"annotation-draw:begin-stroke",
					"annotation-draw:append-stroke",
					"annotation-draw:cancel-stroke",
					"annotation-draw:exit",
					"annotation-draw:configure-brush",
					"annotation-draw:configure-eraser"
				]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: OVERLAY_AUTHORING_SESSION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				}));
				context.disposables.add(context.tools.register({
					id: DRAW_TOOL_ID$1,
					enter: () => void 0,
					exit: () => controller === null || controller === void 0 ? void 0 : controller.exit(),
					canRunOperation: (operationId) => operationId.startsWith("annotation-draw:") || operationId.startsWith("annotation:") || operationId.endsWith(":enter") || operationId === coreOperationIds.loadImage || operationId === coreOperationIds.commitLoadImage || operationId === coreOperationIds.loadState || operationId === coreOperationIds.export || operationId === historyOperationIds.undo || operationId === historyOperationIds.redo
				}));
				const requireController = () => {
					if (!controller) throw new PluginNotInstalledError(drawAnnotationPluginRef.id);
					return controller;
				};
				return Object.freeze({
					enter: (enterOptions = {}) => context.operations.run("annotation-draw:enter", enterOptions, async (value) => {
						await context.tools.enter(DRAW_TOOL_ID$1);
						try {
							requireController().enter(value);
						} catch (error) {
							await context.tools.exit("operation");
							throw error;
						}
					}),
					setSubMode: (mode) => context.operations.run("annotation-draw:set-sub-mode", mode, (value) => requireController().setSubMode(value)),
					beginStroke: (point) => context.operations.run("annotation-draw:begin-stroke", point, (value) => requireController().beginStroke(value)),
					appendStroke: (point) => context.operations.run("annotation-draw:append-stroke", point, (value) => requireController().appendStroke(value)),
					endStroke: () => requireController().endStroke(),
					cancelStroke: () => context.operations.run("annotation-draw:cancel-stroke", void 0, () => requireController().cancelStroke()),
					exit: () => context.operations.run("annotation-draw:exit", void 0, async () => {
						requireController().exit();
						if (context.tools.getActiveToolId() === DRAW_TOOL_ID$1) await context.tools.exit("requested");
					}),
					configureBrush: (patch) => context.operations.run("annotation-draw:configure-brush", patch, (value) => requireController().configureBrush(value)),
					configureEraser: (patch) => context.operations.run("annotation-draw:configure-eraser", patch, (value) => requireController().configureEraser(value)),
					getConfiguration: () => requireController().getConfiguration(),
					getSession: () => requireController().getSession()
				});
			},
			onImageCleared(context) {
				if (context.tools.getActiveToolId() === DRAW_TOOL_ID$1) return context.tools.exit("operation");
				controller === null || controller === void 0 || controller.closeForImage();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/overlay-state/overlay-state-errors.js
	var OverlayStateValidationError = class extends TypeError {
		constructor(issues) {
			const first = issues[0];
			super(`[ImageEditor] Overlay State is invalid${first ? ` at ${first.path}: ${first.message}` : "."}`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OVERLAY_STATE_INVALID"
			});
			Object.defineProperty(this, "issues", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.name = "OverlayStateValidationError";
			this.issues = Object.freeze([...issues]);
		}
	};
	var OverlayStateImageMissingError = class extends Error {
		constructor() {
			super("[ImageEditor] Overlay State requires a loaded Base Image.");
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OVERLAY_STATE_IMAGE_MISSING"
			});
			this.name = "OverlayStateImageMissingError";
		}
	};
	var OverlayStateCodecError = class extends Error {
		constructor(kind, message = "has no compatible State Codec") {
			super(`[ImageEditor] Overlay kind "${kind}" ${message}.`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OVERLAY_STATE_CODEC_UNAVAILABLE"
			});
			this.name = "OverlayStateCodecError";
		}
	};
	var OverlayStateIdConflictError = class extends Error {
		constructor(id) {
			super(`[ImageEditor] Overlay State ID "${id}" already exists.`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OVERLAY_STATE_ID_CONFLICT"
			});
			this.name = "OverlayStateIdConflictError";
		}
	};
	var OverlayStatePluginDisposedError = class extends Error {
		constructor(operation) {
			super(`[ImageEditor] Cannot ${operation} after Overlay State Plugin disposal.`);
			Object.defineProperty(this, "code", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "OVERLAY_STATE_PLUGIN_DISPOSED"
			});
			this.name = "OverlayStatePluginDisposedError";
		}
	};

// dist/esm/plugins/overlay-state/overlay-state-coordinate.js
	function createOverlayStateContext(baseImagePort) {
		const baseImage = baseImagePort.getBaseImage();
		const imageInfo = baseImagePort.getImageInfo();
		if (!baseImage || !imageInfo || !Number.isSafeInteger(imageInfo.naturalWidth) || imageInfo.naturalWidth <= 0 || !Number.isSafeInteger(imageInfo.naturalHeight) || imageInfo.naturalHeight <= 0) throw new OverlayStateImageMissingError();
		const matrixValue = baseImage.calcTransformMatrix();
		if (!isFiniteAffineMatrix(matrixValue)) throw new TypeError("[ImageEditor] Base Image transform is invalid.");
		const matrix = matrixValue;
		const inverse = invertAffine(matrix);
		const naturalWidth = imageInfo.naturalWidth;
		const naturalHeight = imageInfo.naturalHeight;
		const image = Object.freeze({
			naturalWidth,
			naturalHeight,
			mimeType: imageInfo.mimeType
		});
		const canvasScale = Math.sqrt(Math.abs(affineDeterminant(matrix)));
		const scalarReference = Math.min(naturalWidth, naturalHeight) * canvasScale;
		if (!Number.isFinite(scalarReference) || scalarReference <= 0) throw new TypeError("[ImageEditor] Base Image transform is singular.");
		const codec = Object.freeze({
			image,
			toImageNormalized(point) {
				const local = applyAffineToPoint(inverse, point);
				return Object.freeze({
					x: (local.x + naturalWidth / 2) / naturalWidth,
					y: (local.y + naturalHeight / 2) / naturalHeight
				});
			},
			toCanvasPoint(point) {
				return applyAffineToPoint(matrix, {
					x: point.x * naturalWidth - naturalWidth / 2,
					y: point.y * naturalHeight - naturalHeight / 2
				});
			},
			toImageNormalizedScalar(value) {
				if (!Number.isFinite(value)) throw new TypeError("[ImageEditor] Overlay State scalar must be finite.");
				return value / scalarReference;
			},
			toCanvasScalar(value) {
				if (!Number.isFinite(value)) throw new TypeError("[ImageEditor] Overlay State scalar must be finite.");
				return value * scalarReference;
			}
		});
		return Object.freeze({
			codec,
			image
		});
	}

// dist/esm/plugins/overlay-state/overlay-state-types.js
	const OVERLAY_STATE_SCHEMA = "image-editor.overlay-state";
	const OVERLAY_STATE_WIRE_VERSION = 2;
	const OVERLAY_STATE_COORDINATE_SPACE = "image-normalized";

// dist/esm/plugins/overlay-state/overlay-state-validation.js
	const DEFAULT_OVERLAY_STATE_LIMITS = Object.freeze({
		maxPayloadBytes: 5e6,
		maxDepth: 32,
		maxArrayLength: 1e5,
		maxOverlays: 500,
		maxMetadataKeys: 256,
		maxMetadataDepth: 8,
		maxStringLength: 1e4,
		maxIdentifierLength: 128,
		maxCodecPayloadBytes: 1e6,
		maxCoordinates: 2e5,
		maxCoordinateMagnitude: 1e6,
		maxDrawPoints: 1e5,
		maxPathCommands: 1e5
	});
	const PERSISTENT_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/;
	const ROOT_KEYS = /* @__PURE__ */ new Set([
		"schema",
		"version",
		"coordinateSpace",
		"image",
		"overlays",
		"metadata"
	]);
	const IMAGE_KEYS = /* @__PURE__ */ new Set([
		"naturalWidth",
		"naturalHeight",
		"mimeType",
		"sourceId",
		"checksum"
	]);
	const ITEM_KEYS = /* @__PURE__ */ new Set([
		"id",
		"kind",
		"codec",
		"geometry",
		"layer",
		"hidden",
		"locked",
		"metadata",
		"data"
	]);
	const CODEC_KEYS = /* @__PURE__ */ new Set(["type", "version"]);
	const MIME_TYPES = /* @__PURE__ */ new Set([
		"image/jpeg",
		"image/png",
		"image/webp"
	]);
	const MAX_ISSUES = 100;
	function utf8Bytes(value) {
		let bytes = 0;
		for (let index = 0; index < value.length; index += 1) {
			const code = value.charCodeAt(index);
			if (code < 128) bytes += 1;
			else if (code < 2048) bytes += 2;
			else if (code >= 55296 && code <= 56319 && index + 1 < value.length) {
				const next = value.charCodeAt(index + 1);
				if (next >= 56320 && next <= 57343) {
					bytes += 4;
					index += 1;
				} else bytes += 3;
			} else bytes += 3;
		}
		return bytes;
	}
	function addIssue(issues, code, path, message) {
		if (issues.length >= MAX_ISSUES) return;
		issues.push(Object.freeze({
			code,
			path,
			message
		}));
	}
	function accountBytes(context, amount, path) {
		context.estimatedBytes += amount;
		if (context.estimatedBytes <= context.limits.maxPayloadBytes) return true;
		if (!context.payloadLimitReported) {
			context.payloadLimitReported = true;
			addIssue(context.issues, "payload.tooLarge", path, `Payload exceeds ${context.limits.maxPayloadBytes} bytes.`);
		}
		return false;
	}
	function isPlainRecord(value) {
		if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
		const prototype = Object.getPrototypeOf(value);
		return prototype === Object.prototype || prototype === null;
	}
	function cloneJsonValue(value, path, depth, context) {
		if (depth > context.limits.maxDepth) {
			addIssue(context.issues, "value.tooDeep", path, `Value exceeds depth ${context.limits.maxDepth}.`);
			return { ok: false };
		}
		if (value === null) return {
			ok: accountBytes(context, 4, path),
			value: null
		};
		if (typeof value === "boolean") return {
			ok: accountBytes(context, value ? 4 : 5, path),
			value
		};
		if (typeof value === "number") {
			if (!Number.isFinite(value)) {
				addIssue(context.issues, "number.nonFinite", path, "Numbers must be finite.");
				return { ok: false };
			}
			return {
				ok: accountBytes(context, String(value).length, path),
				value
			};
		}
		if (typeof value === "string") {
			if (value.length > context.limits.maxStringLength) {
				addIssue(context.issues, "string.tooLong", path, `String exceeds ${context.limits.maxStringLength} characters.`);
				return { ok: false };
			}
			return {
				ok: accountBytes(context, utf8Bytes(value) + 2, path),
				value
			};
		}
		if (typeof value !== "object") {
			addIssue(context.issues, "value.unsupported", path, "Value must be JSON-compatible.");
			return { ok: false };
		}
		if (context.active.has(value)) {
			addIssue(context.issues, "value.cycle", path, "Cyclic values are not supported.");
			return { ok: false };
		}
		if (Object.getOwnPropertySymbols(value).length > 0) {
			addIssue(context.issues, "value.symbolKey", path, "Symbol keys are not supported.");
			return { ok: false };
		}
		context.active.add(value);
		try {
			if (Array.isArray(value)) {
				if (value.length > context.limits.maxArrayLength) {
					addIssue(context.issues, "array.tooLong", path, `Array exceeds ${context.limits.maxArrayLength} entries.`);
					return { ok: false };
				}
				const keys = Object.keys(value);
				if (keys.length !== value.length || keys.some((key, index) => key !== String(index))) {
					addIssue(context.issues, "array.invalidShape", path, "Arrays must be dense and must not have named properties.");
					return { ok: false };
				}
				const output = [];
				let ok = accountBytes(context, 2, path);
				for (let index = 0; index < value.length && !context.payloadLimitReported; index += 1) {
					const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
					if (!descriptor || !("value" in descriptor)) {
						addIssue(context.issues, "value.accessor", `${path}[${index}]`, "Accessor properties are not supported.");
						ok = false;
						continue;
					}
					const cloned = cloneJsonValue(descriptor.value, `${path}[${index}]`, depth + 1, context);
					ok = cloned.ok && ok;
					output.push(cloned.value);
				}
				return ok ? {
					ok: true,
					value: Object.freeze(output)
				} : { ok: false };
			}
			if (!isPlainRecord(value)) {
				addIssue(context.issues, "object.invalidPrototype", path, "Objects must use a plain or null prototype.");
				return { ok: false };
			}
			const keys = Object.keys(value).sort();
			if (keys.length > context.limits.maxArrayLength) {
				addIssue(context.issues, "object.tooLarge", path, `Object exceeds ${context.limits.maxArrayLength} keys.`);
				return { ok: false };
			}
			if (Object.getOwnPropertyNames(value).length !== keys.length) {
				addIssue(context.issues, "object.nonEnumerable", path, "Non-enumerable properties are not supported.");
				return { ok: false };
			}
			const output = {};
			let ok = accountBytes(context, 2, path);
			for (const key of keys) {
				const childPath = `${path}.${key}`;
				if (isUnsafeObjectKey(key)) {
					addIssue(context.issues, "object.dangerousKey", childPath, "Key is not allowed.");
					ok = false;
					continue;
				}
				if (key.length > context.limits.maxStringLength) {
					addIssue(context.issues, "object.keyTooLong", childPath, "Object key is too long.");
					ok = false;
					continue;
				}
				const descriptor = Object.getOwnPropertyDescriptor(value, key);
				if (!descriptor || !("value" in descriptor)) {
					addIssue(context.issues, "value.accessor", childPath, "Accessor properties are not supported.");
					ok = false;
					continue;
				}
				accountBytes(context, utf8Bytes(key) + 3, childPath);
				const cloned = cloneJsonValue(descriptor.value, childPath, depth + 1, context);
				ok = cloned.ok && ok;
				if (cloned.ok) output[key] = cloned.value;
			}
			return ok ? {
				ok: true,
				value: Object.freeze(output)
			} : { ok: false };
		} finally {
			context.active.delete(value);
		}
	}
	function resolvedPositiveInteger(value, fallback, key) {
		if (value === void 0) return fallback;
		if (!Number.isSafeInteger(value) || value <= 0) throw new TypeError(`[ImageEditor] Overlay State limit "${key}" must be a positive integer.`);
		return value;
	}
	function resolveOverlayStateLimits(base = {}, override = {}) {
		const merged = {
			...base,
			...override
		};
		const entries = Object.entries(DEFAULT_OVERLAY_STATE_LIMITS).map(([key, fallback]) => [key, resolvedPositiveInteger(merged[key], fallback, key)]);
		return Object.freeze(Object.fromEntries(entries));
	}
	function hasOnlyKeys(value, allowed, path, issues) {
		const unknown = Object.keys(value).filter((key) => !allowed.has(key));
		for (const key of unknown) addIssue(issues, "object.unknownKey", `${path}.${key}`, "Unknown field.");
		return unknown.length === 0;
	}
	function validIdentifier(value, path, limits, issues, persistent = false) {
		if (typeof value !== "string" || value.length === 0 || value.length > limits.maxIdentifierLength || !(persistent ? PERSISTENT_ID_PATTERN.test(value) : isRuntimeIdentifier(value))) {
			addIssue(issues, "identifier.invalid", path, "Identifier is invalid.");
			return false;
		}
		return true;
	}
	function validateMetadata(value, path, limits, issues) {
		if (!isPlainRecord(value)) {
			addIssue(issues, "metadata.invalid", path, "Metadata must be an object.");
			return;
		}
		let keys = 0;
		const visit = (entry, entryPath, depth) => {
			if (depth > limits.maxMetadataDepth) {
				addIssue(issues, "metadata.tooDeep", entryPath, `Metadata exceeds depth ${limits.maxMetadataDepth}.`);
				return;
			}
			if (Array.isArray(entry)) {
				for (let index = 0; index < entry.length; index += 1) visit(entry[index], `${entryPath}[${index}]`, depth + 1);
				return;
			}
			if (!isPlainRecord(entry)) return;
			for (const [key, child] of Object.entries(entry)) {
				keys += 1;
				if (keys > limits.maxMetadataKeys) {
					addIssue(issues, "metadata.tooManyKeys", entryPath, `Metadata exceeds ${limits.maxMetadataKeys} keys.`);
					return;
				}
				visit(child, `${entryPath}.${key}`, depth + 1);
			}
		};
		visit(value, path, 0);
	}
	function jsonBytes(value) {
		return utf8Bytes(JSON.stringify(value));
	}
	function inspectCodecValue(value, path, limits, issues) {
		let coordinates = 0;
		const visit = (entry, entryPath, key) => {
			if (typeof entry === "number") {
				coordinates += 1;
				if (Math.abs(entry) > limits.maxCoordinateMagnitude) addIssue(issues, "coordinate.outOfRange", entryPath, `Coordinate magnitude exceeds ${limits.maxCoordinateMagnitude}.`);
				return;
			}
			if (Array.isArray(entry)) {
				if (key === "points" && entry.length > limits.maxDrawPoints) addIssue(issues, "draw.tooManyPoints", entryPath, `Point count exceeds ${limits.maxDrawPoints}.`);
				if ((key === "commands" || key === "path") && entry.length > limits.maxPathCommands) addIssue(issues, "path.tooManyCommands", entryPath, `Path command count exceeds ${limits.maxPathCommands}.`);
				entry.forEach((child, index) => visit(child, `${entryPath}[${index}]`, null));
				return;
			}
			if (!isPlainRecord(entry)) return;
			for (const [childKey, child] of Object.entries(entry)) visit(child, `${entryPath}.${childKey}`, childKey);
		};
		visit(value, path, null);
		if (coordinates > limits.maxCoordinates) addIssue(issues, "coordinate.tooMany", path, `Coordinate count exceeds ${limits.maxCoordinates}.`);
	}
	function validateImage(value, limits, issues) {
		if (!isPlainRecord(value)) {
			addIssue(issues, "image.invalid", "$.image", "Image reference must be an object.");
			return false;
		}
		hasOnlyKeys(value, IMAGE_KEYS, "$.image", issues);
		for (const key of ["naturalWidth", "naturalHeight"]) {
			const dimension = value[key];
			if (!Number.isSafeInteger(dimension) || Number(dimension) <= 0) addIssue(issues, "image.dimensionInvalid", `$.image.${key}`, "Image dimensions must be positive safe integers.");
		}
		if (value.mimeType !== void 0 && (typeof value.mimeType !== "string" || !MIME_TYPES.has(value.mimeType))) addIssue(issues, "image.mimeTypeInvalid", "$.image.mimeType", "MIME type is invalid.");
		for (const key of ["sourceId", "checksum"]) {
			const entry = value[key];
			if (entry !== void 0 && (typeof entry !== "string" || entry.length === 0 || entry.length > limits.maxStringLength)) addIssue(issues, "image.referenceInvalid", `$.image.${key}`, "Image reference is invalid.");
		}
		return true;
	}
	function validateItem(value, index, limits, issues) {
		const path = `$.overlays[${index}]`;
		if (!isPlainRecord(value)) {
			addIssue(issues, "overlay.invalid", path, "Overlay item must be an object.");
			return false;
		}
		hasOnlyKeys(value, ITEM_KEYS, path, issues);
		validIdentifier(value.id, `${path}.id`, limits, issues, true);
		validIdentifier(value.kind, `${path}.kind`, limits, issues);
		if (!isPlainRecord(value.codec)) addIssue(issues, "codec.invalid", `${path}.codec`, "Codec reference must be an object.");
		else {
			hasOnlyKeys(value.codec, CODEC_KEYS, `${path}.codec`, issues);
			validIdentifier(value.codec.type, `${path}.codec.type`, limits, issues);
			if (typeof value.codec.version !== "string" || value.codec.version.length > limits.maxIdentifierLength || !isValidSemVer(value.codec.version)) addIssue(issues, "codec.versionInvalid", `${path}.codec.version`, "Codec version must be valid semantic versioning.");
		}
		if (!Object.prototype.hasOwnProperty.call(value, "geometry")) addIssue(issues, "overlay.geometryMissing", `${path}.geometry`, "Geometry is required.");
		if (!Object.prototype.hasOwnProperty.call(value, "data")) addIssue(issues, "overlay.dataMissing", `${path}.data`, "Codec data is required.");
		if (!Number.isSafeInteger(value.layer) || Number(value.layer) < 0) addIssue(issues, "overlay.layerInvalid", `${path}.layer`, "Layer must be a non-negative integer.");
		if (typeof value.hidden !== "boolean") addIssue(issues, "overlay.hiddenInvalid", `${path}.hidden`, "Hidden must be boolean.");
		if (typeof value.locked !== "boolean") addIssue(issues, "overlay.lockedInvalid", `${path}.locked`, "Locked must be boolean.");
		if (value.metadata !== void 0) validateMetadata(value.metadata, `${path}.metadata`, limits, issues);
		const codecPayload = Object.freeze({
			geometry: value.geometry,
			data: value.data,
			...value.metadata !== void 0 ? { metadata: value.metadata } : {}
		});
		if (jsonBytes(codecPayload) > limits.maxCodecPayloadBytes) addIssue(issues, "codec.payloadTooLarge", path, `Codec payload exceeds ${limits.maxCodecPayloadBytes} bytes.`);
		inspectCodecValue(codecPayload, path, limits, issues);
		return true;
	}
	function validateOverlayStateDocument(payload, limits) {
		const issues = [];
		const cloned = cloneJsonValue(payload, "$", 0, {
			limits,
			issues,
			active: /* @__PURE__ */ new WeakSet(),
			estimatedBytes: 0,
			payloadLimitReported: false
		});
		if (!cloned.ok || !isPlainRecord(cloned.value)) {
			if (cloned.ok) addIssue(issues, "document.invalid", "$", "Document must be an object.");
			return Object.freeze({
				valid: false,
				errors: Object.freeze(issues)
			});
		}
		const document = cloned.value;
		if (jsonBytes(document) > limits.maxPayloadBytes) addIssue(issues, "payload.tooLarge", "$", `Payload exceeds ${limits.maxPayloadBytes} bytes.`);
		hasOnlyKeys(document, ROOT_KEYS, "$", issues);
		if (document.schema !== "image-editor.overlay-state") addIssue(issues, "document.schemaUnsupported", "$.schema", "Schema is unsupported.");
		if (document.version !== 2) addIssue(issues, "document.versionUnsupported", "$.version", "Wire version is unsupported.");
		if (document.coordinateSpace !== "image-normalized") addIssue(issues, "document.coordinateSpaceUnsupported", "$.coordinateSpace", "Coordinate space is unsupported.");
		validateImage(document.image, limits, issues);
		if (!Array.isArray(document.overlays)) addIssue(issues, "document.overlaysInvalid", "$.overlays", "Overlays must be an array.");
		else if (document.overlays.length > limits.maxOverlays) addIssue(issues, "document.tooManyOverlays", "$.overlays", `Overlay count exceeds ${limits.maxOverlays}.`);
		else {
			document.overlays.forEach((item, index) => validateItem(item, index, limits, issues));
			const ids = /* @__PURE__ */ new Set();
			const layers = /* @__PURE__ */ new Set();
			document.overlays.forEach((item, index) => {
				if (!isPlainRecord(item)) return;
				if (typeof item.id === "string") {
					if (ids.has(item.id)) addIssue(issues, "overlay.duplicateId", `$.overlays[${index}].id`, "Persistent IDs must be unique.");
					ids.add(item.id);
				}
				if (Number.isSafeInteger(item.layer)) {
					if (layers.has(Number(item.layer))) addIssue(issues, "overlay.duplicateLayer", `$.overlays[${index}].layer`, "Layer values must be unique.");
					layers.add(Number(item.layer));
				}
			});
		}
		if (document.metadata !== void 0) validateMetadata(document.metadata, "$.metadata", limits, issues);
		if (issues.length > 0) return Object.freeze({
			valid: false,
			errors: Object.freeze(issues)
		});
		return Object.freeze({
			valid: true,
			document,
			errors: Object.freeze([])
		});
	}

// dist/esm/plugins/overlay-state/overlay-state-controller.js
	const IMPORT_OPERATION_ID = "overlay-state:import";
	const MAX_PERSISTENT_ID_LENGTH = 128;
	function invalidResult(issues) {
		return Object.freeze({
			valid: false,
			errors: Object.freeze([...issues])
		});
	}
	function immutableIdMap(entries) {
		return Object.freeze(Object.fromEntries(entries));
	}
	function stateValue(document, index) {
		const item = document.overlays[index];
		return Object.freeze({
			geometry: item.geometry,
			data: item.data,
			...item.metadata !== void 0 ? { metadata: item.metadata } : {}
		});
	}
	function nextAvailableId(id, reserved) {
		for (let sequence = 1; sequence <= Number.MAX_SAFE_INTEGER; sequence += 1) {
			const suffix = `:copy-${sequence}`;
			const prefixLength = MAX_PERSISTENT_ID_LENGTH - suffix.length;
			const candidate = `${id.slice(0, Math.max(1, prefixLength))}${suffix}`;
			if (!reserved.has(candidate)) return candidate;
		}
		throw new OverlayStateIdConflictError(id);
	}
	function isCodecValue(value) {
		return typeof value === "object" && value !== null && Object.prototype.hasOwnProperty.call(value, "geometry") && Object.prototype.hasOwnProperty.call(value, "data");
	}
	function resolveStateKind(overlay, kind) {
		const adapter = overlay.getStateKind(kind);
		const codec = adapter === null || adapter === void 0 ? void 0 : adapter.stateCodec;
		if ((adapter === null || adapter === void 0 ? void 0 : adapter.persistence.mode) !== "persistent" || !codec || typeof codec.type !== "string" || !isRuntimeIdentifier(codec.type) || typeof codec.version !== "string" || !isValidSemVer(codec.version) || typeof codec.serialize !== "function" || typeof codec.validate !== "function" || typeof codec.deserialize !== "function") return null;
		return Object.freeze({
			adapter,
			codec
		});
	}
	function codecAccepts(codec, value) {
		if (!isCodecValue(value)) return false;
		try {
			return codec.validate(value);
		} catch {
			return false;
		}
	}
	var OverlayStateController = class {
		constructor(overlay, baseImage, canvas, diagnostics, configuredLimits) {
			Object.defineProperty(this, "overlay", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: overlay
			});
			Object.defineProperty(this, "baseImage", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: baseImage
			});
			Object.defineProperty(this, "canvas", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: canvas
			});
			Object.defineProperty(this, "diagnostics", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: diagnostics
			});
			Object.defineProperty(this, "configuredLimits", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: configuredLimits
			});
			Object.defineProperty(this, "sequence", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
		}
		validate(payload, options = {}) {
			var _a;
			this.assertActive("validate Overlay State");
			const limits = resolveOverlayStateLimits(this.configuredLimits, options.limits);
			const structural = validateOverlayStateDocument(payload, limits);
			if (!structural.valid || !structural.document) return structural;
			const issues = this.validateCodecs(structural.document, (_a = options.missingKindPolicy) !== null && _a !== void 0 ? _a : "error");
			return issues.length > 0 ? invalidResult(issues) : Object.freeze({
				valid: true,
				document: structural.document,
				errors: Object.freeze([])
			});
		}
		migrate(payload, options = {}) {
			this.assertActive("migrate Overlay State");
			const limits = resolveOverlayStateLimits(this.configuredLimits, options.limits);
			const result = validateOverlayStateDocument(payload, limits);
			if (!result.valid || !result.document) throw new OverlayStateValidationError(result.errors);
			return result.document;
		}
		exportState(options = {}) {
			var _a, _b;
			this.assertActive("export Overlay State");
			const context = createOverlayStateContext(this.baseImage);
			const includeHidden = (_a = options.includeHidden) !== null && _a !== void 0 ? _a : true;
			const missingKindPolicy = (_b = options.missingKindPolicy) !== null && _b !== void 0 ? _b : "error";
			const kinds = options.kinds ? new Set(options.kinds) : null;
			const objects = this.overlay.list({
				includeHidden: true,
				includeLocked: true
			});
			const overlays = [];
			objects.forEach((object, layer) => {
				const classification = this.overlay.classify(object);
				if (!classification) return;
				const adapter = this.overlay.getStateKind(classification.kind);
				if ((adapter === null || adapter === void 0 ? void 0 : adapter.persistence.mode) === "transient") return;
				if (kinds && !kinds.has(classification.kind)) return;
				if (!includeHidden && classification.hidden) return;
				const resolved = resolveStateKind(this.overlay, classification.kind);
				if (!resolved) {
					if (missingKindPolicy === "skip") return;
					throw new OverlayStateCodecError(classification.kind);
				}
				const value = resolved.codec.serialize(object, context.codec);
				if (!codecAccepts(resolved.codec, value)) throw new OverlayStateCodecError(classification.kind, `produced invalid State Codec data for "${classification.persistentId}"`);
				overlays.push({
					id: classification.persistentId,
					kind: classification.kind,
					codec: Object.freeze({
						type: resolved.codec.type,
						version: resolved.codec.version
					}),
					geometry: value.geometry,
					layer,
					hidden: classification.hidden,
					locked: classification.locked,
					...value.metadata !== void 0 ? { metadata: value.metadata } : {},
					data: value.data
				});
			});
			const rawDocument = {
				schema: OVERLAY_STATE_SCHEMA,
				version: 2,
				coordinateSpace: OVERLAY_STATE_COORDINATE_SPACE,
				image: {
					naturalWidth: context.image.naturalWidth,
					naturalHeight: context.image.naturalHeight,
					...context.image.mimeType ? { mimeType: context.image.mimeType } : {}
				},
				overlays,
				...options.metadata !== void 0 ? { metadata: options.metadata } : {}
			};
			const result = this.validate(rawDocument, { missingKindPolicy: "error" });
			if (!result.valid || !result.document) throw new OverlayStateValidationError(result.errors);
			return result.document;
		}
		async importState(payload, options = {}) {
			var _a, _b, _c;
			this.assertActive("import Overlay State");
			const mode = (_a = options.mode) !== null && _a !== void 0 ? _a : "replace";
			const idConflict = (_b = options.idConflict) !== null && _b !== void 0 ? _b : "error";
			const missingKindPolicy = (_c = options.missingKindPolicy) !== null && _c !== void 0 ? _c : "error";
			const validated = this.validate(payload, {
				missingKindPolicy,
				...options.limits ? { limits: options.limits } : {}
			});
			if (!validated.valid || !validated.document) throw new OverlayStateValidationError(validated.errors);
			const document = validated.document;
			const idMapEntries = [];
			const additions = [];
			const preparedObjects = /* @__PURE__ */ new Set();
			const removedObjects = [];
			let skipped = 0;
			const ordered = document.overlays.map((item, index) => ({
				item,
				index
			})).sort((left, right) => left.item.layer - right.item.layer);
			try {
				await this.overlay.mutate({
					id: `overlay-state:import-${++this.sequence}`,
					operationId: IMPORT_OPERATION_ID,
					action: "delete",
					mutate: async () => {
						var _a, _b, _c;
						const context = createOverlayStateContext(this.baseImage);
						const existingObjects = this.overlay.list({
							includeHidden: true,
							includeLocked: true
						});
						const persistentIds = [];
						const persistentObjects = [];
						const allIds = /* @__PURE__ */ new Set();
						for (const object of existingObjects) {
							const classification = this.overlay.classify(object);
							if (!classification) continue;
							allIds.add(classification.persistentId);
							if (((_a = this.overlay.getStateKind(classification.kind)) === null || _a === void 0 ? void 0 : _a.persistence.mode) === "persistent") {
								persistentIds.push(classification.persistentId);
								persistentObjects.push(object);
							}
						}
						const removeIds = mode === "replace" ? Object.freeze(persistentIds) : Object.freeze([]);
						const removeObjects = mode === "replace" ? Object.freeze(persistentObjects) : Object.freeze([]);
						const reserved = new Set(allIds);
						if (mode === "replace") for (const id of removeIds) reserved.delete(id);
						if (context.image.naturalWidth !== document.image.naturalWidth || context.image.naturalHeight !== document.image.naturalHeight) this.diagnostics.reportWarning(/* @__PURE__ */ new Error("Overlay image dimensions differ from the current image."), "Normalized Overlay coordinates will be scaled to the current image.");
						for (const { item, index } of ordered) {
							const resolved = resolveStateKind(this.overlay, item.kind);
							if (!resolved || resolved.codec.type !== item.codec.type || resolved.codec.version !== item.codec.version) {
								if (missingKindPolicy === "skip") {
									skipped += 1;
									continue;
								}
								throw new OverlayStateCodecError(item.kind);
							}
							let persistentId = item.id;
							if (reserved.has(persistentId)) {
								if (idConflict === "error") throw new OverlayStateIdConflictError(persistentId);
								const regenerated = nextAvailableId(persistentId, reserved);
								idMapEntries.push(Object.freeze([persistentId, regenerated]));
								persistentId = regenerated;
							}
							reserved.add(persistentId);
							const value = stateValue(document, index);
							const object = await resolved.codec.deserialize(value, context.codec);
							if (!object || typeof object !== "object" || object.canvas) throw new OverlayStateCodecError(item.kind, "restored an incompatible object");
							preparedObjects.add(object);
							const marked = object;
							marked.editorOverlayKind = item.kind;
							marked.editorOverlayId = persistentId;
							marked.editorOverlayHidden = item.hidden;
							marked.editorOverlayLocked = item.locked;
							(_c = (_b = resolved.adapter).setPersistentId) === null || _c === void 0 || _c.call(_b, object, persistentId);
							if (!resolved.adapter.classify(object)) throw new OverlayStateCodecError(item.kind, "restored an incompatible object");
							if (resolved.adapter.setHidden) resolved.adapter.setHidden(object, item.hidden);
							else object.set({ visible: !item.hidden });
							if (resolved.adapter.setLocked) resolved.adapter.setLocked(object, item.locked);
							else object.set({
								selectable: !item.locked,
								evented: !item.locked
							});
							additions.push(Object.freeze({
								kind: item.kind,
								persistentId,
								object
							}));
						}
						const additionObjects = Object.freeze(additions.map((entry) => entry.object));
						if (new Set(additionObjects).size !== additionObjects.length) throw new OverlayStateCodecError("multiple", "restored duplicate object identities");
						const canvas = this.canvas.requireCanvas("import Overlay State");
						canvas.discardActiveObject();
						for (const object of removeObjects) {
							canvas.remove(object);
							removedObjects.push(object);
						}
						for (const object of additionObjects) canvas.add(object);
					},
					affectedObjects: () => additions.map((entry) => entry.object),
					validate: () => {
						for (const addition of additions) if (this.overlay.getByPersistentId(addition.persistentId) !== addition.object) throw new OverlayStateCodecError(addition.kind, `did not restore "${addition.persistentId}"`);
					},
					metadata: Object.freeze({ mode })
				});
			} catch (error) {
				this.disposePreparedObjects(preparedObjects);
				throw error;
			}
			this.disposePreparedObjects(new Set(removedObjects));
			return Object.freeze({
				mode,
				imported: additions.length,
				skipped,
				idMap: immutableIdMap(idMapEntries)
			});
		}
		dispose() {
			this.disposed = true;
		}
		validateCodecs(document, missingKindPolicy) {
			const issues = [];
			document.overlays.forEach((item, index) => {
				const resolved = resolveStateKind(this.overlay, item.kind);
				if (!resolved || resolved.codec.type !== item.codec.type || resolved.codec.version !== item.codec.version) {
					if (missingKindPolicy === "error") issues.push(Object.freeze({
						code: "codec.unavailable",
						path: `$.overlays[${index}].codec`,
						message: `No compatible State Codec is installed for "${item.kind}".`
					}));
					return;
				}
				if (!codecAccepts(resolved.codec, stateValue(document, index))) issues.push(Object.freeze({
					code: "codec.payloadInvalid",
					path: `$.overlays[${index}]`,
					message: `State Codec payload for "${item.kind}" is invalid.`
				}));
			});
			return Object.freeze(issues);
		}
		disposePreparedObjects(objects) {
			for (const object of objects) {
				if (object.canvas) try {
					object.canvas.remove(object);
				} catch (error) {
					this.diagnostics.reportWarning(error, "Overlay State rejected-object detachment failed.");
				}
				try {
					object.dispose();
				} catch (error) {
					this.diagnostics.reportWarning(error, "Overlay State rejected-object cleanup failed.");
				}
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new OverlayStatePluginDisposedError(operation);
		}
	};

// dist/esm/plugins/overlay-state/index.js
	const overlayStatePluginRef = definePluginRef("plugin:overlay-state", "1.0.0");
	function overlayStatePlugin(options = {}) {
		const limits = resolveOverlayStateLimits(options.limits);
		let controller = null;
		return definePlugin({
			ref: overlayStatePluginRef,
			manifest: {
				id: overlayStatePluginRef.id,
				version: "1.0.0",
				apiVersion: overlayStatePluginRef.apiVersion,
				engine: "^3.0.0",
				requires: [
					{
						token: OVERLAY_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:canvas-read"]
			},
			setupMode: "sync",
			setup(context) {
				const overlay = context.capabilities.require(OVERLAY_CAPABILITY);
				const baseImage = context.capabilities.require(BASE_IMAGE_READ_CAPABILITY);
				const canvas = context.capabilities.require(CANVAS_READ_CAPABILITY);
				const diagnostics = context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY);
				context.operations.register({
					id: "overlay-state:import",
					mode: "mutation",
					conflictDomains: PERSISTENT_OVERLAY_MUTATION_CONFLICT_DOMAINS,
					reentrancy: "queue"
				});
				controller = new OverlayStateController(overlay, baseImage, canvas, diagnostics, limits);
				return controller;
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/plugins/dom-controls/dom-controls-controller.js
	var DomControlsConfigurationError = class extends Error {
		constructor(message) {
			super(`[ImageEditor] ${message}`);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "DomControlsConfigurationError"
			});
		}
	};
	const runtimeRefreshStates = /* @__PURE__ */ new WeakMap();
	function getRuntimeRefreshState(owner) {
		const state = runtimeRefreshStates.get(owner);
		if (!state) throw new Error("[ImageEditor] DOM Controls runtime refresh state is unavailable.");
		return state;
	}
	function invalidatePendingRuntimeRefresh(owner) {
		const state = getRuntimeRefreshState(owner);
		const pending = state.pending;
		state.pending = null;
		if (!(pending === null || pending === void 0 ? void 0 : pending.cancel)) return;
		try {
			pending.cancel();
		} catch {}
	}
	function isObject(value) {
		return typeof value === "object" && value !== null;
	}
	function isEventTarget(value) {
		return isObject(value) && typeof value.addEventListener === "function" && typeof value.removeEventListener === "function";
	}
	function isElement(value) {
		return isObject(value) && value.nodeType === 1 && isObject(value.ownerDocument) && isEventTarget(value);
	}
	function resolveElement(ownerDocument, target, label) {
		let element = target;
		if (typeof target === "string") {
			try {
				element = ownerDocument.querySelector(target);
			} catch (error) {
				throw new DomControlsConfigurationError(`${label} uses an invalid selector "${target}": ${String(error)}`);
			}
			if (!element) throw new DomControlsConfigurationError(`${label} selector "${target}" did not match an element.`);
		}
		if (!isElement(element)) throw new DomControlsConfigurationError(`${label} must resolve to a DOM element.`);
		if (element.ownerDocument !== ownerDocument) throw new DomControlsConfigurationError(`${label} belongs to a different document than ownerDocument.`);
		return element;
	}
	function resolveButton(ownerDocument, target, label) {
		const element = resolveElement(ownerDocument, target, label);
		if (!("disabled" in element) || typeof element.disabled !== "boolean") throw new DomControlsConfigurationError(`${label} must resolve to a button control.`);
		return element;
	}
	function resolveInput(ownerDocument, target, label) {
		const element = resolveElement(ownerDocument, target, label);
		if (!("value" in element) || !("checked" in element)) throw new DomControlsConfigurationError(`${label} must resolve to an input control.`);
		return element;
	}
	function resolveApi(binding, label) {
		if (!binding) return null;
		if (typeof binding.resolve !== "function") throw new DomControlsConfigurationError(`${label}.plugin.resolve must be a function.`);
		const api = binding.resolve();
		if (!isObject(api)) throw new DomControlsConfigurationError(`${label}.plugin did not resolve a Plugin API.`);
		return api;
	}
	function disposeRegistration(registration) {
		const result = typeof registration === "function" ? registration() : registration.dispose();
		if (result instanceof Promise) result.catch(() => void 0);
	}
	function readNumericInput(input, label) {
		if (input.value.trim() === "") throw new DomControlsConfigurationError(`${label} must contain a number.`);
		const value = input.valueAsNumber;
		const parsed = Number.isFinite(value) ? value : Number(input.value);
		if (!Number.isFinite(parsed)) throw new DomControlsConfigurationError(`${label} must contain a finite number.`);
		return parsed;
	}
	function isEditableNode(value, ownerDocument) {
		let current = value;
		while (isElement(current) && current.ownerDocument === ownerDocument) {
			const tagName = String(current.tagName).toLowerCase();
			if (tagName === "input" || tagName === "textarea" || tagName === "select" || current.isContentEditable === true || current.getAttribute("contenteditable") === "true" || current.getAttribute("contenteditable") === "") return true;
			current = current.parentElement;
		}
		return false;
	}
	var DomControlsController = class {
		constructor(options, diagnostics) {
			Object.defineProperty(this, "diagnostics", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: diagnostics
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "apis", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "removers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "subscriptions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "buttons", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "synchronizers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "occupiedBindings", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Map()
			});
			Object.defineProperty(this, "bound", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "pendingActions", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			this.options = options;
			runtimeRefreshStates.set(this, { pending: null });
		}
		bind() {
			var _a, _b, _c, _d, _e, _f, _g, _h, _j, _k, _l;
			if (this.disposed) throw new DomControlsConfigurationError("DOM Controls cannot bind after disposal.");
			if (this.bound) throw new DomControlsConfigurationError("DOM Controls are already bound.");
			const options = this.requireOptions();
			if ((options.transform || options.history || options.masks || options.filters || options.crop || options.mosaic || options.annotations || options.text || options.shape || options.draw || options.keyboard) && !options.ownerDocument) throw new DomControlsConfigurationError("ownerDocument is required when DOM controls are configured.");
			try {
				this.apis = Object.freeze({
					transform: resolveApi((_a = options.transform) === null || _a === void 0 ? void 0 : _a.plugin, "transform"),
					history: resolveApi((_b = options.history) === null || _b === void 0 ? void 0 : _b.plugin, "history"),
					masks: resolveApi((_c = options.masks) === null || _c === void 0 ? void 0 : _c.plugin, "masks"),
					filters: resolveApi((_d = options.filters) === null || _d === void 0 ? void 0 : _d.plugin, "filters"),
					crop: resolveApi((_e = options.crop) === null || _e === void 0 ? void 0 : _e.plugin, "crop"),
					mosaic: resolveApi((_f = options.mosaic) === null || _f === void 0 ? void 0 : _f.plugin, "mosaic"),
					annotations: resolveApi((_g = options.annotations) === null || _g === void 0 ? void 0 : _g.plugin, "annotations"),
					text: resolveApi((_h = options.text) === null || _h === void 0 ? void 0 : _h.plugin, "text"),
					shape: resolveApi((_j = options.shape) === null || _j === void 0 ? void 0 : _j.plugin, "shape"),
					draw: resolveApi((_k = options.draw) === null || _k === void 0 ? void 0 : _k.plugin, "draw"),
					overlays: resolveApi((_l = options.keyboard) === null || _l === void 0 ? void 0 : _l.overlays, "keyboard.overlays")
				});
				if (options.ownerDocument) this.bindConfiguredControls(options.ownerDocument, options);
				this.bound = true;
				this.synchronizeControls();
			} catch (error) {
				this.releaseBindings();
				this.apis = null;
				throw error;
			}
		}
		refresh() {
			if (this.disposed || !this.bound) throw new DomControlsConfigurationError("DOM Controls must be initialized before refresh.");
			const options = this.requireOptions();
			this.releaseBindings();
			if (options.ownerDocument) this.bindConfiguredControls(options.ownerDocument, options);
			this.synchronizeControls();
		}
		synchronizeControls() {
			if (this.disposed) throw new DomControlsConfigurationError("DOM Controls cannot refresh after disposal.");
			if (!this.bound) throw new DomControlsConfigurationError("DOM Controls cannot refresh before editor initialization.");
			invalidatePendingRuntimeRefresh(this);
			for (const synchronize of this.synchronizers) synchronize();
			for (const button of this.buttons) button.element.disabled = this.pendingActions > 0 || !button.available();
		}
		refreshFromRuntime() {
			var _a, _b;
			if (!this.bound || this.disposed) return;
			const state = getRuntimeRefreshState(this);
			if (state.pending) return;
			let pending;
			const run = () => {
				if (state.pending !== pending) return;
				state.pending = null;
				if (!this.bound || this.disposed) return;
				try {
					this.synchronizeControls();
				} catch (error) {
					this.reportActionError("dom-controls:refresh", error);
				}
			};
			const ownerWindow = (_b = (_a = this.options) === null || _a === void 0 ? void 0 : _a.ownerDocument) === null || _b === void 0 ? void 0 : _b.defaultView;
			if (typeof (ownerWindow === null || ownerWindow === void 0 ? void 0 : ownerWindow.requestAnimationFrame) === "function") {
				let handle = null;
				const cancelAnimationFrame = ownerWindow.cancelAnimationFrame;
				pending = { cancel: typeof cancelAnimationFrame === "function" ? () => {
					if (handle !== null) cancelAnimationFrame.call(ownerWindow, handle);
				} : null };
				state.pending = pending;
				handle = ownerWindow.requestAnimationFrame(run);
				return;
			}
			pending = { cancel: null };
			state.pending = pending;
			queueMicrotask(run);
		}
		getStatus() {
			return Object.freeze({
				isBound: this.bound,
				isBusy: this.pendingActions > 0,
				isDisposed: this.disposed,
				bindingCount: this.removers.length + this.subscriptions.length
			});
		}
		dispose() {
			if (this.disposed) return;
			this.disposed = true;
			this.releaseBindings();
			this.apis = null;
			this.options = null;
			this.bound = false;
		}
		bindConfiguredControls(ownerDocument, options) {
			this.bindTransform(ownerDocument, options);
			this.bindHistory(ownerDocument, options);
			this.bindMasks(ownerDocument, options);
			this.bindFilters(ownerDocument, options);
			this.bindCrop(ownerDocument, options);
			this.bindMosaic(ownerDocument, options);
			this.bindAnnotations(ownerDocument, options);
			this.bindText(ownerDocument, options);
			this.bindShape(ownerDocument, options);
			this.bindDraw(ownerDocument, options);
			this.bindKeyboard(ownerDocument, options);
		}
		bindTransform(ownerDocument, options) {
			const controls = options.transform;
			const api = this.requireApis().transform;
			if (!controls || !api) return;
			if (controls.scaleInput) {
				const input = resolveInput(ownerDocument, controls.scaleInput, "transform.scaleInput");
				this.listen(input, "change", () => {
					if (this.pendingActions > 0 || input.value.trim() === "") {
						this.synchronizeControls();
						return;
					}
					try {
						const scale = readNumericInput(input, "transform.scaleInput");
						this.runAction("transform:scale", () => api.scale(scale));
					} catch (error) {
						this.reportActionError("transform:scale", error);
					}
				});
				this.synchronizers.push(() => {
					input.value = String(api.getState().scale);
					input.disabled = this.pendingActions > 0;
				});
			}
			this.button(ownerDocument, controls.zoomInButton, "transform.zoomInButton", () => api.zoomIn());
			this.button(ownerDocument, controls.zoomOutButton, "transform.zoomOutButton", () => api.zoomOut());
			this.button(ownerDocument, controls.rotateLeftButton, "transform.rotateLeftButton", () => api.rotate(-90));
			this.button(ownerDocument, controls.rotateRightButton, "transform.rotateRightButton", () => api.rotate(90));
			this.button(ownerDocument, controls.flipHorizontalButton, "transform.flipHorizontalButton", () => api.flipHorizontal());
			this.button(ownerDocument, controls.flipVerticalButton, "transform.flipVerticalButton", () => api.flipVertical());
			this.button(ownerDocument, controls.resetButton, "transform.resetButton", () => api.resetImageTransform());
			this.render(ownerDocument, controls.status, "transform.status", () => api.getState());
		}
		bindHistory(ownerDocument, options) {
			const controls = options.history;
			const api = this.requireApis().history;
			if (!controls || !api) return;
			if (controls.enabledInput) {
				const input = resolveInput(ownerDocument, controls.enabledInput, "history.enabledInput");
				this.listen(input, "change", () => {
					this.runAction("history:toggle", () => input.checked ? api.enable({ baseline: "current" }) : api.disable({ clear: false }));
				});
				this.synchronizers.push(() => {
					input.checked = api.getState().isEnabled;
					input.disabled = this.pendingActions > 0;
				});
			}
			this.button(ownerDocument, controls.undoButton, "history.undoButton", () => api.undo(), () => api.canUndo());
			this.button(ownerDocument, controls.redoButton, "history.redoButton", () => api.redo(), () => api.canRedo());
			this.button(ownerDocument, controls.clearButton, "history.clearButton", () => api.clear(), () => api.length > 0);
			this.render(ownerDocument, controls.status, "history.status", () => api.getState());
			this.subscribe(api.onChange(() => this.refreshFromRuntime()));
		}
		bindMasks(ownerDocument, options) {
			const controls = options.masks;
			const api = this.requireApis().masks;
			if (!controls || !api) return;
			this.button(ownerDocument, controls.removeSelectedButton, "masks.removeSelectedButton", () => api.removeSelected(), () => api.getAll().length > 0);
			this.button(ownerDocument, controls.removeAllButton, "masks.removeAllButton", () => api.removeAll(), () => api.getAll().length > 0);
			this.render(ownerDocument, controls.list, "masks.list", () => api.getAll());
		}
		bindFilters(ownerDocument, options) {
			const controls = options.filters;
			const api = this.requireApis().filters;
			if (!controls || !api) return;
			let status = Object.freeze({
				isPreviewing: api.isPreviewing,
				committedFilterCount: api.getState().filters.length,
				previewFilterCount: 0,
				configuration: api.getConfiguration()
			});
			this.button(ownerDocument, controls.commitButton, "filters.commitButton", () => api.commit(), () => api.isPreviewing);
			this.button(ownerDocument, controls.cancelButton, "filters.cancelButton", () => api.cancelPreview(), () => api.isPreviewing);
			this.button(ownerDocument, controls.clearButton, "filters.clearButton", () => api.clear(), () => api.getState().filters.length > 0);
			this.render(ownerDocument, controls.status, "filters.status", () => status);
			this.subscribe(api.subscribe((nextStatus) => {
				status = nextStatus;
				this.refreshFromRuntime();
			}));
		}
		bindCrop(ownerDocument, options) {
			const controls = options.crop;
			const api = this.requireApis().crop;
			if (!controls || !api) return;
			this.button(ownerDocument, controls.enterButton, "crop.enterButton", () => api.enter(controls.enterOptions), () => !api.isActive);
			this.button(ownerDocument, controls.applyButton, "crop.applyButton", () => api.apply(), () => api.isActive);
			this.button(ownerDocument, controls.cancelButton, "crop.cancelButton", () => api.cancel(), () => api.isActive);
			this.render(ownerDocument, controls.status, "crop.status", () => Object.freeze({
				isActive: api.isActive,
				session: api.getSession()
			}));
			this.subscribe(api.subscribe(() => this.refreshFromRuntime()));
		}
		bindMosaic(ownerDocument, options) {
			const controls = options.mosaic;
			const api = this.requireApis().mosaic;
			if (!controls || !api) return;
			this.button(ownerDocument, controls.enterButton, "mosaic.enterButton", () => api.enter(controls.enterOptions), () => !api.isActive);
			this.button(ownerDocument, controls.commitButton, "mosaic.commitButton", () => api.commit(), () => api.isActive);
			this.button(ownerDocument, controls.cancelButton, "mosaic.cancelButton", () => api.cancel(), () => api.isActive);
			this.render(ownerDocument, controls.status, "mosaic.status", () => Object.freeze({
				isActive: api.isActive,
				session: api.getSession()
			}));
			this.subscribe(api.subscribe(() => this.refreshFromRuntime()));
		}
		bindAnnotations(ownerDocument, options) {
			const controls = options.annotations;
			const api = this.requireApis().annotations;
			if (!controls || !api) return;
			const status = () => {
				const annotations = api.list({
					includeHidden: true,
					includeLocked: true
				});
				return Object.freeze({
					annotations,
					selectionIds: Object.freeze(annotations.filter((entry) => entry.selected).map((entry) => entry.id))
				});
			};
			this.button(ownerDocument, controls.clearSelectionButton, "annotations.clearSelectionButton", () => api.clearSelection(), () => status().selectionIds.length > 0);
			this.button(ownerDocument, controls.removeSelectionButton, "annotations.removeSelectionButton", async () => {
				const selected = status().annotations.filter((entry) => entry.selected && !entry.locked);
				for (const entry of selected) await api.remove(entry.id);
			}, () => status().annotations.some((entry) => entry.selected && !entry.locked));
			this.button(ownerDocument, controls.removeAllButton, "annotations.removeAllButton", () => api.removeAll(), () => status().annotations.length > 0);
			this.render(ownerDocument, controls.list, "annotations.list", () => status().annotations);
			this.render(ownerDocument, controls.status, "annotations.status", status);
			this.subscribe(api.subscribe(() => this.refreshFromRuntime()));
		}
		bindText(ownerDocument, options) {
			const controls = options.text;
			const api = this.requireApis().text;
			if (!controls || !api) return;
			this.button(ownerDocument, controls.createButton, "text.createButton", () => api.create(controls.createOptions));
			this.button(ownerDocument, controls.commitButton, "text.commitButton", () => api.commitEditing(), () => api.getEditingSession() !== null);
			this.button(ownerDocument, controls.cancelButton, "text.cancelButton", () => api.cancelEditing(), () => api.getEditingSession() !== null);
			this.render(ownerDocument, controls.status, "text.status", () => Object.freeze({ editing: api.getEditingSession() }));
			this.subscribe(api.subscribe(() => this.refreshFromRuntime()));
		}
		bindShape(ownerDocument, options) {
			const controls = options.shape;
			const api = this.requireApis().shape;
			if (!controls || !api) return;
			if (controls.enterButton && !controls.enterOptions) throw new DomControlsConfigurationError("shape.enterOptions is required when shape.enterButton is configured.");
			this.button(ownerDocument, controls.enterButton, "shape.enterButton", () => api.enter(controls.enterOptions), () => api.getSession() === null);
			this.button(ownerDocument, controls.commitButton, "shape.commitButton", () => api.commit(), () => {
				const session = api.getSession();
				return session !== null && session.geometry !== null;
			});
			this.button(ownerDocument, controls.cancelButton, "shape.cancelButton", () => api.cancel(), () => api.getSession() !== null);
			this.render(ownerDocument, controls.status, "shape.status", () => api.getSession());
		}
		bindDraw(ownerDocument, options) {
			const controls = options.draw;
			const api = this.requireApis().draw;
			if (!controls || !api) return;
			this.button(ownerDocument, controls.enterButton, "draw.enterButton", () => api.enter(controls.enterOptions), () => api.getSession() === null);
			this.button(ownerDocument, controls.cancelStrokeButton, "draw.cancelStrokeButton", () => api.cancelStroke(), () => {
				var _a;
				return ((_a = api.getSession()) === null || _a === void 0 ? void 0 : _a.isStrokeActive) === true;
			});
			this.button(ownerDocument, controls.exitButton, "draw.exitButton", () => api.exit(), () => api.getSession() !== null);
			this.render(ownerDocument, controls.status, "draw.status", () => api.getSession());
		}
		bindKeyboard(ownerDocument, options) {
			const keyboard = options.keyboard;
			if (!keyboard) return;
			const target = this.resolveKeyboardTarget(ownerDocument, keyboard.target);
			this.listen(target, "keydown", (event) => {
				const keyboardEvent = event;
				if (keyboardEvent.defaultPrevented || keyboardEvent.repeat || keyboardEvent.isComposing) return;
				if (keyboard.allowInEditable !== true && isEditableNode(keyboardEvent.target, ownerDocument)) return;
				try {
					const action = this.keyboardAction(keyboardEvent, options);
					if (!action) return;
					keyboardEvent.preventDefault();
					this.runAction(action.name, action.run);
				} catch (error) {
					this.reportActionError("dom-controls:keyboard", error);
				}
			});
		}
		keyboardAction(event, options) {
			var _a, _b, _c, _d, _e, _f, _g;
			const keyboard = options.keyboard;
			const apis = this.requireApis();
			const modifier = event.ctrlKey || event.metaKey;
			const logicalKey = typeof event.key === "string" ? event.key.toLowerCase() : "";
			const key = logicalKey && !/\p{ASCII}/u.test(logicalKey) && /^Key[ZY]$/u.test(event.code) ? event.code.slice(3).toLowerCase() : logicalKey;
			if (keyboard.historyActions !== false && modifier && !event.altKey) {
				if (key === "z" && event.shiftKey || key === "y" && !event.shiftKey) {
					if (!((_a = apis.history) === null || _a === void 0 ? void 0 : _a.canRedo())) return null;
					return Object.freeze({
						name: historyOperationIds.redo,
						run: () => apis.history.redo()
					});
				}
				if (key === "z" && !event.shiftKey) {
					if (!((_b = apis.history) === null || _b === void 0 ? void 0 : _b.canUndo())) return null;
					return Object.freeze({
						name: historyOperationIds.undo,
						run: () => apis.history.undo()
					});
				}
			}
			if (keyboard.cancelActiveSession !== false && (event.key === "Escape" || event.key === "Esc") && !modifier && !event.altKey) {
				const cancellers = [];
				if ((_c = apis.text) === null || _c === void 0 ? void 0 : _c.getEditingSession()) cancellers.push(() => apis.text.cancelEditing());
				if ((_d = apis.shape) === null || _d === void 0 ? void 0 : _d.getSession()) cancellers.push(() => apis.shape.cancel());
				if ((_e = apis.draw) === null || _e === void 0 ? void 0 : _e.getSession()) cancellers.push(() => apis.draw.exit());
				if ((_f = apis.crop) === null || _f === void 0 ? void 0 : _f.isActive) cancellers.push(() => apis.crop.cancel());
				if ((_g = apis.mosaic) === null || _g === void 0 ? void 0 : _g.isActive) cancellers.push(() => apis.mosaic.cancel());
				if (cancellers.length === 0) return null;
				return Object.freeze({
					name: "dom-controls:cancel-active-session",
					run: () => Promise.all(cancellers.map((cancel) => cancel()))
				});
			}
			if (keyboard.removeSelection !== false && (event.key === "Delete" || event.key === "Backspace") && !modifier && !event.altKey && !event.shiftKey) {
				const overlays = apis.overlays;
				if (!overlays) return null;
				const ids = overlays.getSelection().ids.filter((id) => {
					var _a;
					const object = overlays.getByPersistentId(id);
					return object ? ((_a = overlays.classify(object)) === null || _a === void 0 ? void 0 : _a.locked) === false : false;
				});
				if (ids.length === 0) return null;
				return Object.freeze({
					name: "overlay:remove-selection",
					run: () => overlays.remove(ids)
				});
			}
			return null;
		}
		resolveKeyboardTarget(ownerDocument, target) {
			if (target === void 0 || target === ownerDocument) return ownerDocument;
			if (typeof target === "string" || isElement(target)) return resolveElement(ownerDocument, target, "keyboard.target");
			if (!isEventTarget(target) || isObject(target) && target.nodeType !== 9) throw new DomControlsConfigurationError("keyboard.target must be ownerDocument, an element, or a selector.");
			throw new DomControlsConfigurationError("keyboard.target belongs to a different document than ownerDocument.");
		}
		button(ownerDocument, target, label, action, available = () => true) {
			if (!target) return;
			const element = resolveButton(ownerDocument, target, label);
			this.buttons.push({
				element,
				available
			});
			this.listen(element, "click", () => this.runAction(label, action));
		}
		render(ownerDocument, adapter, label, read) {
			if (!adapter) return;
			if (typeof adapter.render !== "function") throw new DomControlsConfigurationError(`${label}.render must be a function.`);
			const target = resolveElement(ownerDocument, adapter.target, `${label}.target`);
			this.synchronizers.push(() => adapter.render(target, read()));
		}
		listen(target, eventName, listener) {
			var _a;
			const events = (_a = this.occupiedBindings.get(target)) !== null && _a !== void 0 ? _a : /* @__PURE__ */ new Set();
			if (events.has(eventName)) throw new DomControlsConfigurationError(`The same target cannot bind the "${eventName}" event more than once.`);
			events.add(eventName);
			this.occupiedBindings.set(target, events);
			target.addEventListener(eventName, listener);
			this.removers.push(() => target.removeEventListener(eventName, listener));
		}
		subscribe(registration) {
			this.subscriptions.push(registration);
		}
		runAction(action, run) {
			if (this.disposed || !this.bound) return;
			this.pendingActions += 1;
			try {
				this.synchronizeControls();
			} catch (error) {
				this.reportActionError("dom-controls:refresh", error);
			}
			Promise.resolve().then(run).catch((error) => this.reportActionError(action, error)).finally(() => {
				this.pendingActions = Math.max(0, this.pendingActions - 1);
				if (this.disposed || !this.bound) return;
				try {
					this.synchronizeControls();
				} catch (error) {
					this.reportActionError("dom-controls:refresh", error);
				}
			});
		}
		reportActionError(action, error) {
			var _a;
			const event = Object.freeze({
				action,
				error
			});
			const listener = (_a = this.options) === null || _a === void 0 ? void 0 : _a.onActionError;
			if (listener) try {
				listener(event);
			} catch (listenerError) {
				this.diagnostics.reportWarning(listenerError, `DOM Controls error listener failed while handling "${action}".`);
			}
			this.diagnostics.reportError(error, `DOM Controls action "${action}" failed.`);
		}
		releaseBindings() {
			invalidatePendingRuntimeRefresh(this);
			for (let index = this.subscriptions.length - 1; index >= 0; index -= 1) try {
				disposeRegistration(this.subscriptions[index]);
			} catch (error) {
				this.diagnostics.reportWarning(error, "DOM Controls subscription cleanup failed.");
			}
			for (let index = this.removers.length - 1; index >= 0; index -= 1) try {
				this.removers[index]();
			} catch (error) {
				this.diagnostics.reportWarning(error, "DOM Controls listener cleanup failed.");
			}
			this.subscriptions.length = 0;
			this.removers.length = 0;
			this.buttons.length = 0;
			this.synchronizers.length = 0;
			this.occupiedBindings.clear();
		}
		requireOptions() {
			if (!this.options) throw new DomControlsConfigurationError("DOM Controls options are unavailable.");
			return this.options;
		}
		requireApis() {
			if (!this.apis) throw new DomControlsConfigurationError("DOM Controls Plugin APIs are unavailable.");
			return this.apis;
		}
	};

// dist/esm/plugins/dom-controls/index.js
	const domControlsPluginRef = definePluginRef("plugin:dom-controls", "1.0.0");
	function collectPluginDependencies$1(options) {
		var _a;
		if (typeof options !== "object" || options === null || Array.isArray(options)) throw new DomControlsConfigurationError("DOM Controls options must be an object.");
		const bindings = [];
		const addBinding = (value, label) => {
			if (typeof value !== "object" || value === null || Array.isArray(value)) throw new DomControlsConfigurationError(`${label} requires a PluginRef and API resolver.`);
			const binding = value;
			if (!binding.ref || typeof binding.resolve !== "function") throw new DomControlsConfigurationError(`${label} requires a PluginRef and API resolver.`);
			bindings.push(binding);
		};
		const addSection = (value, label) => {
			if (value === void 0) return;
			if (typeof value !== "object" || value === null || Array.isArray(value)) throw new DomControlsConfigurationError(`${label} must be an object.`);
			addBinding(value.plugin, `${label}.plugin`);
		};
		addSection(options.transform, "transform");
		addSection(options.history, "history");
		addSection(options.masks, "masks");
		addSection(options.filters, "filters");
		addSection(options.crop, "crop");
		addSection(options.mosaic, "mosaic");
		addSection(options.annotations, "annotations");
		addSection(options.text, "text");
		addSection(options.shape, "shape");
		addSection(options.draw, "draw");
		if (((_a = options.keyboard) === null || _a === void 0 ? void 0 : _a.overlays) !== void 0) addBinding(options.keyboard.overlays, "keyboard.overlays");
		const dependencies = /* @__PURE__ */ new Map();
		for (const binding of bindings) {
			const existing = dependencies.get(binding.ref.id);
			if (existing && existing !== binding.ref) throw new DomControlsConfigurationError(`DOM Controls received conflicting PluginRef objects for "${binding.ref.id}".`);
			dependencies.set(binding.ref.id, binding.ref);
		}
		return Object.freeze([...dependencies.values()]);
	}
	function domControlsPlugin(options = {}) {
		const requiresPlugins = collectPluginDependencies$1(options);
		let configuredOptions = options;
		let controller = null;
		return definePlugin({
			ref: domControlsPluginRef,
			manifest: {
				id: domControlsPluginRef.id,
				version: "1.0.0",
				apiVersion: domControlsPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins,
				requires: [{
					token: CORE_DIAGNOSTICS_CAPABILITY,
					range: "^1.0.0"
				}]
			},
			setupMode: "sync",
			setup(context) {
				if (!configuredOptions) throw new DomControlsConfigurationError("DOM Controls options are unavailable.");
				controller = new DomControlsController(configuredOptions, context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY));
				configuredOptions = null;
				context.disposables.add(controller);
				for (const operationId of ["dom-controls:bind", "dom-controls:refresh"]) context.disposables.add(context.operations.register({
					id: operationId,
					mode: "busy",
					conflictDomains: ["state"],
					reentrancy: "queue"
				}));
				for (const eventName of [
					"document:committed",
					"geometry:committed",
					"image:loaded",
					"image:cleared",
					"state:loaded"
				]) context.disposables.add(context.events.on(eventName, () => controller === null || controller === void 0 ? void 0 : controller.refreshFromRuntime()));
				const requireController = () => {
					if (!controller) throw new DomControlsConfigurationError("DOM Controls are not installed.");
					return controller;
				};
				return Object.freeze({
					refresh: () => requireController().refresh(),
					getStatus: () => requireController().getStatus()
				});
			},
			onInit() {
				controller === null || controller === void 0 || controller.bind();
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				configuredOptions = null;
			}
		});
	}

// dist/esm/plugins/canvas-interactions/fabric-pointer-source.js
	function finiteNumber(value) {
		return typeof value === "number" && Number.isFinite(value) ? value : null;
	}
	function pointerId(event) {
		return finiteNumber(event.pointerId);
	}
	function pointerType(event) {
		return typeof event.pointerType === "string" && event.pointerType.length > 0 ? event.pointerType : null;
	}
	function samePointer(activePointerId, event) {
		const incoming = pointerId(event);
		return activePointerId === null || incoming === null || activePointerId === incoming;
	}
	var FabricPointerSource = class {
		constructor(canvas, coordinates, sink) {
			Object.defineProperty(this, "canvas", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: canvas
			});
			Object.defineProperty(this, "coordinates", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: coordinates
			});
			Object.defineProperty(this, "sink", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: sink
			});
			Object.defineProperty(this, "disposers", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "activePointerId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "pointerActive", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.disposers.push(canvas.on("mouse:down", (event) => this.handleDown(event)), canvas.on("mouse:move", (event) => this.handleMove(event)), canvas.on("mouse:up", (event) => this.handleUp(event)));
			const view = canvas.upperCanvasEl.ownerDocument.defaultView;
			if (view) {
				const handleWindowUp = (event) => this.handleNativeUp(event);
				const handleCancel = () => this.cancelActivePointer();
				view.addEventListener("pointerup", handleWindowUp);
				view.addEventListener("pointercancel", handleCancel);
				view.addEventListener("blur", handleCancel);
				canvas.upperCanvasEl.addEventListener("lostpointercapture", handleCancel);
				this.disposers.push(() => view.removeEventListener("pointerup", handleWindowUp), () => view.removeEventListener("pointercancel", handleCancel), () => view.removeEventListener("blur", handleCancel), () => canvas.upperCanvasEl.removeEventListener("lostpointercapture", handleCancel));
			}
		}
		dispose() {
			if (this.disposed) return;
			this.disposed = true;
			this.cancelActivePointer();
			for (const dispose of this.disposers.splice(0).reverse()) dispose();
		}
		handleDown(event) {
			var _a, _b;
			if (this.disposed || this.pointerActive) return;
			const native = event.e;
			if (native.isPrimary === false || ((_a = finiteNumber(native.button)) !== null && _a !== void 0 ? _a : 0) !== 0) return;
			const sample = this.createSample(event.scenePoint, (_b = event.target) !== null && _b !== void 0 ? _b : null, native);
			if (!sample) return;
			this.pointerActive = true;
			this.activePointerId = sample.pointerId;
			this.sink.down(sample);
		}
		handleMove(event) {
			var _a;
			if (this.disposed || !this.pointerActive) return;
			const native = event.e;
			if (!samePointer(this.activePointerId, native)) return;
			const sample = this.createSample(event.scenePoint, (_a = event.target) !== null && _a !== void 0 ? _a : null, native);
			if (sample) this.sink.move(sample);
		}
		handleUp(event) {
			var _a;
			if (this.disposed || !this.pointerActive) return;
			const native = event.e;
			if (!samePointer(this.activePointerId, native)) return;
			const sample = this.createSample(event.scenePoint, (_a = event.target) !== null && _a !== void 0 ? _a : null, native);
			this.clearPointer();
			if (sample) this.sink.up(sample);
			else this.sink.cancel();
		}
		handleNativeUp(event) {
			if (this.disposed || !this.pointerActive || !samePointer(this.activePointerId, event)) return;
			if (event.target === this.canvas.upperCanvasEl) return;
			const scenePoint = this.canvas.getScenePoint(event);
			const sample = this.createSample(scenePoint, null, event);
			this.clearPointer();
			if (sample) this.sink.up(sample);
			else this.sink.cancel();
		}
		cancelActivePointer() {
			if (!this.pointerActive) return;
			this.clearPointer();
			this.sink.cancel();
		}
		clearPointer() {
			this.pointerActive = false;
			this.activePointerId = null;
		}
		createSample(scenePoint, target, native) {
			var _a, _b;
			if (!Number.isFinite(scenePoint.x) || !Number.isFinite(scenePoint.y)) return null;
			const canvasPoint = Object.freeze({
				x: scenePoint.x,
				y: scenePoint.y
			});
			return Object.freeze({
				canvasPoint,
				imagePoint: this.coordinates.toImagePoint(canvasPoint),
				geometryRevision: this.coordinates.getGeometryRevision(),
				timestamp: (_a = finiteNumber(native.timeStamp)) !== null && _a !== void 0 ? _a : Date.now(),
				pointerId: pointerId(native),
				pointerType: pointerType(native),
				button: (_b = finiteNumber(native.button)) !== null && _b !== void 0 ? _b : 0,
				shiftKey: native.shiftKey === true,
				altKey: native.altKey === true,
				ctrlKey: native.ctrlKey === true,
				metaKey: native.metaKey === true,
				target
			});
		}
	};

// dist/esm/plugins/canvas-interactions/interaction-runtime.js
	function isPromiseLike(value) {
		return (typeof value === "object" || typeof value === "function") && value !== null && typeof value.then === "function";
	}
	var InteractionRuntime = class {
		constructor(bindings, tools, diagnostics, options, onStatusChange) {
			Object.defineProperty(this, "bindings", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: bindings
			});
			Object.defineProperty(this, "diagnostics", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: diagnostics
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: options
			});
			Object.defineProperty(this, "onStatusChange", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: onStatusChange
			});
			Object.defineProperty(this, "toolSubscription", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "activeToolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "activeGesture", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "epoch", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "lifecycleEpoch", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: 0
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.assertUniqueBindings();
			this.activeToolId = tools.getActiveToolId();
			this.toolSubscription = tools.subscribe(({ activeToolId }) => {
				this.activeToolId = activeToolId;
				const owner = this.activeGesture;
				if (owner && owner.binding.toolId !== activeToolId) this.invalidateLocal("tool-change");
				else this.onStatusChange();
			}, { emitCurrent: false });
		}
		down(sample) {
			if (this.disposed || this.activeGesture || !this.activeToolId) return;
			const binding = this.bindings.find((candidate) => candidate.toolId === this.activeToolId);
			if (!binding) return;
			const epoch = ++this.epoch;
			const lifecycleEpoch = this.lifecycleEpoch;
			const gestureContext = Object.freeze({
				epoch,
				isCurrent: () => this.isEpochCurrent(epoch),
				canResume: (toolId) => !this.disposed && this.lifecycleEpoch === lifecycleEpoch && (this.activeToolId === null || this.activeToolId === toolId)
			});
			try {
				const claim = binding.claim({
					sample,
					activeToolId: this.activeToolId,
					gesture: gestureContext
				});
				if (!claim) return;
				this.activeGesture = {
					binding,
					gesture: claim.gesture,
					epoch,
					geometryRevision: sample.geometryRevision,
					ending: false
				};
				this.onStatusChange();
				if (isPromiseLike(claim.started)) observePromise(claim.started, (error) => {
					var _a;
					if (((_a = this.activeGesture) === null || _a === void 0 ? void 0 : _a.epoch) === epoch) this.handleError(error, binding.id, "claim");
				});
			} catch (error) {
				this.handleError(error, binding.id, "claim");
			}
		}
		move(sample) {
			const owner = this.activeGesture;
			if (!owner || owner.ending || !this.isSampleCurrent(owner, sample)) return;
			this.invoke(owner, "move", () => owner.binding.move(owner.gesture, sample));
		}
		up(sample) {
			const owner = this.activeGesture;
			if (!owner || owner.ending || !this.isSampleCurrent(owner, sample)) return;
			owner.ending = true;
			this.invoke(owner, "end", () => owner.binding.end(owner.gesture, sample), true);
		}
		cancel() {
			if (this.disposed) return;
			observePromise(this.cancelGesture("pointer-cancel"), () => void 0);
		}
		async cancelGesture(reason = "requested") {
			this.assertActive("cancel Canvas interactions");
			const owner = this.activeGesture;
			this.invalidateLocal(reason);
			if (!owner) return;
			try {
				await owner.binding.cancel(owner.gesture, reason);
			} catch (error) {
				this.reportError(error, owner.binding.id, "cancel");
				throw error;
			}
		}
		invalidateLifecycle(reason) {
			if (this.disposed) return;
			this.lifecycleEpoch += 1;
			this.invalidateLocal(reason);
		}
		status() {
			var _a;
			const activeBinding = this.activeToolId ? this.bindings.find((binding) => binding.toolId === this.activeToolId) : void 0;
			return Object.freeze({
				activeBindingId: (_a = activeBinding === null || activeBinding === void 0 ? void 0 : activeBinding.id) !== null && _a !== void 0 ? _a : null,
				gestureActive: this.activeGesture !== null
			});
		}
		dispose() {
			if (this.disposed) return;
			this.lifecycleEpoch += 1;
			this.invalidateLocal("dispose");
			this.activeToolId = null;
			this.disposed = true;
			const cleanup = this.toolSubscription.dispose();
			if (isPromiseLike(cleanup)) observePromise(cleanup, (error) => {
				this.diagnostics.reportWarning(error, "Canvas interaction Tool subscription cleanup failed.");
			});
		}
		invoke(owner, operation, task, complete = false) {
			try {
				const result = task();
				if (isPromiseLike(result)) observePromise(Promise.resolve(result).then(() => {
					if (complete && this.activeGesture === owner) this.complete(owner);
				}), (error) => {
					if (this.activeGesture === owner) this.handleError(error, owner.binding.id, operation);
				});
				else if (complete && this.activeGesture === owner) this.complete(owner);
			} catch (error) {
				this.handleError(error, owner.binding.id, operation);
			}
		}
		complete(owner) {
			if (this.activeGesture !== owner) return;
			this.activeGesture = null;
			this.onStatusChange();
		}
		isSampleCurrent(owner, sample) {
			if (sample.geometryRevision === owner.geometryRevision) return true;
			this.invalidateLocal("image-replaced");
			return false;
		}
		isEpochCurrent(epoch) {
			var _a;
			return !this.disposed && this.epoch === epoch && ((_a = this.activeGesture) === null || _a === void 0 ? void 0 : _a.epoch) === epoch;
		}
		invalidateLocal(_reason) {
			this.epoch += 1;
			const hadGesture = this.activeGesture !== null;
			this.activeGesture = null;
			if (hadGesture) this.onStatusChange();
		}
		handleError(error, bindingId, operation) {
			const owner = this.activeGesture;
			this.invalidateLocal("error");
			if (owner) try {
				const cleanup = owner.binding.cancel(owner.gesture, "error");
				if (isPromiseLike(cleanup)) observePromise(cleanup, (cleanupError) => {
					this.reportError(cleanupError, owner.binding.id, "cancel");
				});
			} catch (cleanupError) {
				this.reportError(cleanupError, owner.binding.id, "cancel");
			}
			this.reportError(error, bindingId, operation);
		}
		reportError(error, bindingId, operation) {
			var _a, _b;
			this.diagnostics.reportError(error, `Canvas interaction ${operation} failed${bindingId ? ` for "${bindingId}"` : ""}.`);
			try {
				(_b = (_a = this.options).onInteractionError) === null || _b === void 0 || _b.call(_a, error, Object.freeze({
					bindingId,
					operation
				}));
			} catch (callbackError) {
				this.diagnostics.reportWarning(callbackError, "A Canvas interaction error observer failed.");
			}
		}
		assertUniqueBindings() {
			const ids = /* @__PURE__ */ new Set();
			const tools = /* @__PURE__ */ new Set();
			for (const binding of this.bindings) {
				if (ids.has(binding.id)) throw new Error(`[ImageEditor] Duplicate Canvas interaction binding "${binding.id}".`);
				if (tools.has(binding.toolId)) throw new Error(`[ImageEditor] Canvas interaction Tool "${binding.toolId}" has multiple bindings.`);
				ids.add(binding.id);
				tools.add(binding.toolId);
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new Error(`[ImageEditor] Cannot ${operation} after Canvas Interactions disposal.`);
		}
	};

// dist/esm/plugins/canvas-interactions/pointer-coordinate-mapper.js
	var PointerCoordinateMapper = class {
		constructor(baseImage) {
			Object.defineProperty(this, "baseImage", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: baseImage
			});
		}
		getGeometryRevision() {
			return this.baseImage.getGeometryRevision();
		}
		toImagePoint(scenePoint) {
			const image = this.baseImage.getBaseImage();
			const imageInfo = this.baseImage.getImageInfo();
			if (!image || !imageInfo) return null;
			const matrixValue = image.calcTransformMatrix();
			if (!isFiniteAffineMatrix(matrixValue)) return null;
			const local = applyAffineToPoint(invertAffine(matrixValue), scenePoint);
			const x = local.x + imageInfo.naturalWidth / 2;
			const y = local.y + imageInfo.naturalHeight / 2;
			if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x >= imageInfo.naturalWidth || y < 0 || y >= imageInfo.naturalHeight) return null;
			return Object.freeze({
				x,
				y
			});
		}
	};

// dist/esm/plugins/canvas-interactions/canvas-property-lease.js
	var CanvasPropertyLease = class {
		constructor(target, key, owned) {
			Object.defineProperty(this, "target", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: target
			});
			Object.defineProperty(this, "key", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: key
			});
			Object.defineProperty(this, "owned", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: owned
			});
			Object.defineProperty(this, "previous", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "active", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: true
			});
			this.previous = target[key];
			target[key] = owned;
		}
		dispose() {
			if (!this.active) return;
			this.active = false;
			if (this.target[this.key] === this.owned) this.target[this.key] = this.previous;
		}
	};
	var CanvasPropertyLeaseGroup = class {
		constructor() {
			Object.defineProperty(this, "leases", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "active", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: true
			});
		}
		add(lease) {
			if (!this.active) {
				lease.dispose();
				throw new Error("[ImageEditor] Cannot add a Canvas property lease after release.");
			}
			this.leases.push(lease);
			return lease;
		}
		dispose() {
			if (!this.active) return;
			this.active = false;
			for (const lease of this.leases.reverse()) lease.dispose();
			this.leases.length = 0;
		}
	};

// dist/esm/plugins/canvas-interactions/canvas-interactions-controller.js
	var CanvasInteractionsController = class {
		constructor(host, tools, options, bindings = []) {
			Object.defineProperty(this, "host", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: host
			});
			Object.defineProperty(this, "listeners", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: /* @__PURE__ */ new Set()
			});
			Object.defineProperty(this, "runtime", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "options", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "canvas", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "pointerSource", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "propertyLeases", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "leasedBindingId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "disposed", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			this.options = options;
			this.runtime = new InteractionRuntime(bindings, tools, host, options, () => {
				this.updateCanvasPresentation();
				this.publishStatus();
			});
		}
		refresh() {
			this.assertActive("refresh Canvas interactions");
			const canvas = this.host.getCanvas();
			if (canvas === this.canvas && this.pointerSource) return;
			this.releasePointerSource();
			this.canvas = canvas;
			if (canvas) this.pointerSource = new FabricPointerSource(canvas, new PointerCoordinateMapper(this.host), this.runtime);
			this.updateCanvasPresentation();
			this.publishStatus();
		}
		async cancel(reason = "requested") {
			this.assertActive("cancel Canvas interactions");
			await this.runtime.cancelGesture(reason);
		}
		getStatus() {
			return this.status();
		}
		subscribe(listener) {
			this.assertActive("subscribe to Canvas interaction status");
			if (typeof listener !== "function") throw new TypeError("[ImageEditor] Canvas interaction status listener must be a function.");
			this.listeners.add(listener);
			this.invokeListener(listener, this.status());
			let active = true;
			return Object.freeze({ dispose: () => {
				if (!active) return;
				active = false;
				this.listeners.delete(listener);
			} });
		}
		dispose() {
			if (this.disposed) return;
			this.runtime.dispose();
			this.releasePointerSource();
			this.disposed = true;
			this.publishStatus();
			this.listeners.clear();
		}
		status() {
			return Object.freeze({
				isBound: this.pointerSource !== null,
				isDisposed: this.disposed,
				...this.runtime.status()
			});
		}
		releasePointerSource() {
			var _a;
			this.releaseCanvasPresentation();
			(_a = this.pointerSource) === null || _a === void 0 || _a.dispose();
			this.pointerSource = null;
			this.canvas = null;
		}
		invalidateLifecycle(reason) {
			this.runtime.invalidateLifecycle(reason);
		}
		updateCanvasPresentation() {
			const canvas = this.canvas;
			const bindingId = this.runtime.status().activeBindingId;
			if (canvas && this.propertyLeases && this.leasedBindingId === bindingId) return;
			this.releaseCanvasPresentation();
			if (!canvas || !bindingId) return;
			const cursor = this.cursorFor(bindingId);
			const allowSelection = bindingId === "text";
			const leases = new CanvasPropertyLeaseGroup();
			leases.add(new CanvasPropertyLease(canvas, "defaultCursor", cursor));
			leases.add(new CanvasPropertyLease(canvas, "hoverCursor", cursor));
			leases.add(new CanvasPropertyLease(canvas, "selection", allowSelection));
			leases.add(new CanvasPropertyLease(canvas, "skipTargetFind", !allowSelection));
			this.propertyLeases = leases;
			this.leasedBindingId = bindingId;
			canvas.requestRenderAll();
		}
		releaseCanvasPresentation() {
			var _a;
			if (!this.propertyLeases) return;
			this.propertyLeases.dispose();
			this.propertyLeases = null;
			this.leasedBindingId = null;
			(_a = this.canvas) === null || _a === void 0 || _a.requestRenderAll();
		}
		cursorFor(bindingId) {
			var _a, _b, _c, _d, _e, _f, _g, _h;
			if (bindingId === "text") return (_b = (_a = this.options.cursors) === null || _a === void 0 ? void 0 : _a.text) !== null && _b !== void 0 ? _b : "text";
			if (bindingId === "shape") return (_d = (_c = this.options.cursors) === null || _c === void 0 ? void 0 : _c.shape) !== null && _d !== void 0 ? _d : "crosshair";
			if (bindingId === "draw") return (_f = (_e = this.options.cursors) === null || _e === void 0 ? void 0 : _e.draw) !== null && _f !== void 0 ? _f : "crosshair";
			return (_h = (_g = this.options.cursors) === null || _g === void 0 ? void 0 : _g.mosaic) !== null && _h !== void 0 ? _h : "crosshair";
		}
		publishStatus() {
			const status = this.status();
			for (const listener of [...this.listeners]) this.invokeListener(listener, status);
		}
		invokeListener(listener, status) {
			try {
				listener(status);
			} catch (error) {
				this.host.reportWarning(error, "A Canvas interaction status listener failed.");
			}
		}
		assertActive(operation) {
			if (this.disposed) throw new Error(`[ImageEditor] Cannot ${operation} after Canvas Interactions disposal.`);
		}
	};

// dist/esm/plugins/canvas-interactions/canvas-interactions-error.js
	var CanvasInteractionsConfigurationError = class extends Error {
		constructor(message) {
			super(`[ImageEditor] ${message}`);
			Object.defineProperty(this, "name", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "CanvasInteractionsConfigurationError"
			});
		}
	};

// dist/esm/plugins/canvas-interactions/schedulers/latest-value-scheduler.js
	var LatestValueScheduler = class {
		constructor(worker) {
			Object.defineProperty(this, "worker", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: worker
			});
			Object.defineProperty(this, "pending", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "flushWaiters", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "running", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "cancelled", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "failure", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
		}
		pushLatest(value) {
			if (this.cancelled) return Promise.resolve();
			if (this.failure !== null) return Promise.reject(this.failure);
			return new Promise((resolve, reject) => {
				var _a;
				(_a = this.pending) === null || _a === void 0 || _a.resolve();
				this.pending = {
					value,
					resolve,
					reject
				};
				this.startNext();
			});
		}
		flush() {
			if (this.failure !== null) return Promise.reject(this.failure);
			if (!this.running && !this.pending) return Promise.resolve();
			return new Promise((resolve, reject) => {
				this.flushWaiters.push({
					resolve,
					reject
				});
			});
		}
		cancel() {
			var _a;
			if (this.cancelled) return;
			this.cancelled = true;
			(_a = this.pending) === null || _a === void 0 || _a.resolve();
			this.pending = null;
			this.settleFlushWaiters();
		}
		startNext() {
			if (this.running || this.cancelled || this.failure !== null) return;
			const scheduled = this.pending;
			if (!scheduled) {
				this.settleFlushWaiters();
				return;
			}
			this.pending = null;
			this.running = true;
			Promise.resolve().then(() => this.worker(scheduled.value)).then(() => scheduled.resolve(), (error) => {
				var _a;
				if (this.cancelled) {
					scheduled.resolve();
					return;
				}
				this.failure = error;
				scheduled.reject(error);
				(_a = this.pending) === null || _a === void 0 || _a.reject(error);
				this.pending = null;
			}).finally(() => {
				this.running = false;
				if (!this.cancelled && this.failure === null && this.pending) this.startNext();
				else this.settleFlushWaiters();
			});
		}
		settleFlushWaiters() {
			if (this.running) return;
			for (const waiter of this.flushWaiters.splice(0)) if (this.failure !== null) waiter.reject(this.failure);
			else waiter.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/bindings/shape-interaction-binding.js
	const SHAPE_TOOL_ID = "annotation:shape";
	const DEFAULT_MINIMUM_DRAG_DISTANCE = 2;
	function geometry(kind, start, end) {
		if (kind === "rect") return Object.freeze({
			kind,
			left: Math.min(start.x, end.x),
			top: Math.min(start.y, end.y),
			width: Math.abs(end.x - start.x),
			height: Math.abs(end.y - start.y)
		});
		return Object.freeze({
			kind,
			start: Object.freeze({ ...start }),
			end: Object.freeze({ ...end })
		});
	}
	function validFinalGeometry(value) {
		return value.kind !== "rect" || value.width > 0 && value.height > 0;
	}
	var ShapeInteractionBinding = class {
		constructor(options) {
			var _a;
			Object.defineProperty(this, "id", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "shape"
			});
			Object.defineProperty(this, "toolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: SHAPE_TOOL_ID
			});
			Object.defineProperty(this, "apiValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "minimumDragDistance", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "continuous", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "plugin", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.plugin = options.plugin;
			this.minimumDragDistance = (_a = options.minimumDragDistance) !== null && _a !== void 0 ? _a : DEFAULT_MINIMUM_DRAG_DISTANCE;
			if (!Number.isFinite(this.minimumDragDistance) || this.minimumDragDistance < 0) throw new TypeError("[ImageEditor] Shape minimum drag distance must be a finite non-negative number.");
			this.continuous = options.continuous === true;
		}
		claim(context) {
			const session = this.api().getSession();
			if (!session) return null;
			const gesture = {
				start: context.sample.canvasPoint,
				kind: session.kind,
				sessionOptions: session.options,
				context: context.gesture,
				previews: new LatestValueScheduler((value) => {
					if (!context.gesture.isCurrent()) return;
					return this.api().updatePreview(value);
				})
			};
			return Object.freeze({ gesture });
		}
		move(gesture, sample) {
			return gesture.previews.pushLatest(geometry(gesture.kind, gesture.start, sample.canvasPoint));
		}
		async end(gesture, sample) {
			const distance = Math.hypot(sample.canvasPoint.x - gesture.start.x, sample.canvasPoint.y - gesture.start.y);
			const finalGeometry = geometry(gesture.kind, gesture.start, sample.canvasPoint);
			if (distance < this.minimumDragDistance || !validFinalGeometry(finalGeometry)) {
				gesture.previews.cancel();
				await this.api().cancel();
				return;
			}
			await gesture.previews.pushLatest(finalGeometry);
			await gesture.previews.flush();
			if (!gesture.context.isCurrent()) return;
			await this.api().commit();
			if (this.continuous && gesture.context.canResume(this.toolId)) await this.api().enter(gesture.sessionOptions);
		}
		async cancel(gesture, _reason) {
			gesture.previews.cancel();
			const api = this.api();
			if (api.getSession()) await api.cancel();
		}
		api() {
			var _a;
			return (_a = this.apiValue) !== null && _a !== void 0 ? _a : this.apiValue = this.plugin.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/schedulers/ordered-sample-scheduler.js
	var OrderedSampleScheduler = class {
		constructor(worker) {
			Object.defineProperty(this, "worker", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: worker
			});
			Object.defineProperty(this, "pending", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "flushWaiters", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: []
			});
			Object.defineProperty(this, "running", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "cancelled", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: false
			});
			Object.defineProperty(this, "failure", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
		}
		push(sample) {
			if (this.cancelled) return Promise.resolve();
			if (this.failure !== null) return Promise.reject(this.failure);
			return new Promise((resolve, reject) => {
				this.pending.push({
					sample,
					resolve,
					reject
				});
				this.startNext();
			});
		}
		flush() {
			if (this.failure !== null) return Promise.reject(this.failure);
			if (!this.running && this.pending.length === 0) return Promise.resolve();
			return new Promise((resolve, reject) => {
				this.flushWaiters.push({
					resolve,
					reject
				});
			});
		}
		cancel() {
			if (this.cancelled) return;
			this.cancelled = true;
			for (const scheduled of this.pending.splice(0)) scheduled.resolve();
			this.settleFlushWaiters();
		}
		startNext() {
			if (this.running || this.cancelled || this.failure !== null) return;
			const scheduled = this.pending.shift();
			if (!scheduled) {
				this.settleFlushWaiters();
				return;
			}
			this.running = true;
			Promise.resolve().then(() => this.worker(scheduled.sample)).then(() => scheduled.resolve(), (error) => {
				if (this.cancelled) {
					scheduled.resolve();
					return;
				}
				this.failure = error;
				scheduled.reject(error);
				for (const pending of this.pending.splice(0)) pending.reject(error);
			}).finally(() => {
				this.running = false;
				if (!this.cancelled && this.failure === null && this.pending.length > 0) this.startNext();
				else this.settleFlushWaiters();
			});
		}
		settleFlushWaiters() {
			if (this.running) return;
			for (const waiter of this.flushWaiters.splice(0)) if (this.failure !== null) waiter.reject(this.failure);
			else waiter.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/bindings/draw-interaction-binding.js
	const DRAW_TOOL_ID = "annotation:draw";
	var DrawInteractionBinding = class {
		constructor(options) {
			Object.defineProperty(this, "id", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "draw"
			});
			Object.defineProperty(this, "toolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: DRAW_TOOL_ID
			});
			Object.defineProperty(this, "plugin", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "apiValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			this.plugin = options.plugin;
		}
		claim(context) {
			const session = this.api().getSession();
			if (!session || session.isStrokeActive) return null;
			const started = Promise.resolve().then(async () => {
				if (!context.gesture.isCurrent()) return;
				await this.api().beginStroke(context.sample.canvasPoint);
			});
			const gesture = {
				context: context.gesture,
				started,
				samples: new OrderedSampleScheduler(async (point) => {
					await started;
					if (!context.gesture.isCurrent()) return;
					await this.api().appendStroke(point);
				})
			};
			return Object.freeze({
				gesture,
				started
			});
		}
		move(gesture, sample) {
			return gesture.samples.push(sample.canvasPoint);
		}
		async end(gesture, _sample) {
			await gesture.started;
			await gesture.samples.flush();
			if (!gesture.context.isCurrent()) return;
			await this.api().endStroke();
		}
		async cancel(gesture, _reason) {
			var _a;
			gesture.samples.cancel();
			try {
				await gesture.started;
			} catch {
				return;
			}
			const api = this.api();
			if ((_a = api.getSession()) === null || _a === void 0 ? void 0 : _a.isStrokeActive) await api.cancelStroke();
		}
		api() {
			var _a;
			return (_a = this.apiValue) !== null && _a !== void 0 ? _a : this.apiValue = this.plugin.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/bindings/mosaic-interaction-binding.js
	const MOSAIC_TOOL_ID = "plugin:mosaic";
	function mosaicPoint(point) {
		return Object.freeze({
			xPx: point.x,
			yPx: point.y
		});
	}
	var MosaicInteractionBinding = class {
		constructor(options) {
			Object.defineProperty(this, "id", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "mosaic"
			});
			Object.defineProperty(this, "toolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: MOSAIC_TOOL_ID
			});
			Object.defineProperty(this, "plugin", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "apiValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			this.plugin = options.plugin;
		}
		claim(context) {
			const session = this.api().getSession();
			const startPoint = context.sample.imagePoint;
			if (!session || session.isStrokeActive || !startPoint) return null;
			const started = Promise.resolve().then(async () => {
				if (!context.gesture.isCurrent()) return;
				await this.api().beginStroke(mosaicPoint(startPoint));
			});
			const gesture = {
				context: context.gesture,
				started,
				samples: new OrderedSampleScheduler(async (point) => {
					await started;
					if (!context.gesture.isCurrent()) return;
					await this.api().appendStroke(mosaicPoint(point));
				})
			};
			return Object.freeze({
				gesture,
				started
			});
		}
		move(gesture, sample) {
			if (sample.imagePoint) return gesture.samples.push(sample.imagePoint);
		}
		async end(gesture, _sample) {
			await gesture.started;
			await gesture.samples.flush();
			if (!gesture.context.isCurrent()) return;
			await this.api().endStroke();
		}
		async cancel(gesture, _reason) {
			gesture.samples.cancel();
			try {
				await gesture.started;
			} catch {
				return;
			}
			const api = this.api();
			if (api.getSession()) await api.cancel();
		}
		api() {
			var _a;
			return (_a = this.apiValue) !== null && _a !== void 0 ? _a : this.apiValue = this.plugin.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/bindings/text-interaction-binding.js
	const TEXT_TOOL_ID = "annotation:text";
	const TEXT_KIND = "annotation:text";
	function textClassification(overlays, sample) {
		if (!sample.target) return null;
		const classification = overlays.classify(sample.target);
		if (!classification || classification.kind !== TEXT_KIND || classification.hidden || classification.locked) return null;
		return classification;
	}
	var TextInteractionBinding = class {
		constructor(options) {
			var _a, _b, _c;
			Object.defineProperty(this, "id", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: "text"
			});
			Object.defineProperty(this, "toolId", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: TEXT_TOOL_ID
			});
			Object.defineProperty(this, "textBinding", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "overlayBinding", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "annotationBinding", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "textValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "overlayValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "annotationValue", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: null
			});
			Object.defineProperty(this, "blankClick", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "existingTextClick", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			Object.defineProperty(this, "retargetEditing", {
				enumerable: true,
				configurable: true,
				writable: true,
				value: void 0
			});
			this.textBinding = options.plugin;
			this.overlayBinding = options.overlays;
			this.annotationBinding = options.annotations;
			this.blankClick = (_a = options.blankClick) !== null && _a !== void 0 ? _a : "create";
			this.existingTextClick = (_b = options.existingTextClick) !== null && _b !== void 0 ? _b : "edit";
			this.retargetEditing = (_c = options.retargetEditing) !== null && _c !== void 0 ? _c : "commit";
			if (this.blankClick !== "create" && this.blankClick !== "ignore") throw new TypeError("[ImageEditor] Text blank-click policy is invalid.");
			if (this.existingTextClick !== "edit" && this.existingTextClick !== "select") throw new TypeError("[ImageEditor] Existing Text click policy is invalid.");
			if (this.retargetEditing !== "commit" && this.retargetEditing !== "cancel") throw new TypeError("[ImageEditor] Text editing retarget policy is invalid.");
		}
		claim(context) {
			const classification = textClassification(this.overlays(), context.sample);
			let target;
			if (classification) target = Object.freeze({
				kind: "text",
				id: classification.persistentId
			});
			else if (!context.sample.target && this.blankClick === "create") target = Object.freeze({ kind: "blank" });
			else return null;
			return Object.freeze({ gesture: {
				moved: false,
				context: context.gesture,
				point: context.sample.canvasPoint,
				target
			} });
		}
		move(gesture, sample) {
			if (Math.hypot(sample.canvasPoint.x - gesture.point.x, sample.canvasPoint.y - gesture.point.y) > 4) gesture.moved = true;
		}
		async end(gesture, sample) {
			this.move(gesture, sample);
			if (!gesture.context.isCurrent() || gesture.moved) return;
			if (gesture.target.kind === "text") {
				await this.activateExisting(gesture, gesture.target.id);
				return;
			}
			if (!await this.finishCurrentEditing(gesture, null)) return;
			const id = await this.text().create({
				left: gesture.point.x,
				top: gesture.point.y
			});
			if (!gesture.context.canResume(this.toolId)) return;
			await this.text().beginEditing(id);
		}
		cancel(_gesture, _reason) {}
		async activateExisting(gesture, id) {
			const current = this.text().getEditingSession();
			if ((current === null || current === void 0 ? void 0 : current.annotationId) === id) return;
			if (!await this.finishCurrentEditing(gesture, id)) return;
			if (this.existingTextClick === "select") {
				await this.annotations().select([id]);
				return;
			}
			await this.text().beginEditing(id);
		}
		async finishCurrentEditing(gesture, nextId) {
			const text = this.text();
			const current = text.getEditingSession();
			if (!current || current.annotationId === nextId) return true;
			if (this.retargetEditing === "commit") await text.commitEditing();
			else await text.cancelEditing();
			if (!gesture.context.canResume(this.toolId)) return false;
			await text.enter();
			return gesture.context.canResume(this.toolId);
		}
		text() {
			var _a;
			return (_a = this.textValue) !== null && _a !== void 0 ? _a : this.textValue = this.textBinding.resolve();
		}
		overlays() {
			var _a;
			return (_a = this.overlayValue) !== null && _a !== void 0 ? _a : this.overlayValue = this.overlayBinding.resolve();
		}
		annotations() {
			var _a;
			return (_a = this.annotationValue) !== null && _a !== void 0 ? _a : this.annotationValue = this.annotationBinding.resolve();
		}
	};

// dist/esm/plugins/canvas-interactions/bindings/create-bindings.js
	function createCanvasInteractionBindings(options) {
		const bindings = [];
		if (options.text) bindings.push(new TextInteractionBinding(options.text));
		if (options.shape) bindings.push(new ShapeInteractionBinding(options.shape));
		if (options.draw) bindings.push(new DrawInteractionBinding(options.draw));
		if (options.mosaic) bindings.push(new MosaicInteractionBinding(options.mosaic));
		return Object.freeze(bindings);
	}

// dist/esm/plugins/canvas-interactions/index.js
	const canvasInteractionsPluginRef = definePluginRef("plugin:canvas-interactions", "1.0.0");
	function collectPluginDependencies(options) {
		if (typeof options !== "object" || options === null || Array.isArray(options)) throw new CanvasInteractionsConfigurationError("Canvas Interactions options must be an object.");
		const bindings = [];
		const addBinding = (value, label) => {
			if (typeof value !== "object" || value === null || Array.isArray(value)) throw new CanvasInteractionsConfigurationError(`${label} requires a PluginRef and API resolver.`);
			const binding = value;
			if (!binding.ref || typeof binding.resolve !== "function") throw new CanvasInteractionsConfigurationError(`${label} requires a PluginRef and API resolver.`);
			bindings.push(binding);
		};
		const addSection = (value, label, bindingNames) => {
			if (value === void 0 || value === false) return;
			if (typeof value !== "object" || value === null || Array.isArray(value)) throw new CanvasInteractionsConfigurationError(`${label} must be an object or false.`);
			const section = value;
			for (const bindingName of bindingNames) addBinding(section[bindingName], `${label}.${bindingName}`);
		};
		addSection(options.text, "text", [
			"plugin",
			"overlays",
			"annotations"
		]);
		addSection(options.shape, "shape", ["plugin"]);
		addSection(options.draw, "draw", ["plugin"]);
		addSection(options.mosaic, "mosaic", ["plugin"]);
		const dependencies = /* @__PURE__ */ new Map();
		for (const binding of bindings) {
			const existing = dependencies.get(binding.ref.id);
			if (existing && existing !== binding.ref) throw new CanvasInteractionsConfigurationError(`Canvas Interactions received conflicting PluginRef objects for "${binding.ref.id}".`);
			dependencies.set(binding.ref.id, binding.ref);
		}
		return Object.freeze([...dependencies.values()]);
	}
	function canvasInteractionsPlugin(options = {}) {
		const requiresPlugins = collectPluginDependencies(options);
		let controller = null;
		return definePlugin({
			ref: canvasInteractionsPluginRef,
			manifest: {
				id: canvasInteractionsPluginRef.id,
				version: "1.0.0",
				apiVersion: canvasInteractionsPluginRef.apiVersion,
				engine: "^3.0.0",
				requiresPlugins,
				requires: [
					{
						token: CANVAS_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: BASE_IMAGE_READ_CAPABILITY,
						range: "^1.0.0"
					},
					{
						token: CORE_DIAGNOSTICS_CAPABILITY,
						range: "^1.0.0"
					}
				],
				permissions: ["fabric:canvas-read", "fabric:global-mutation"]
			},
			setupMode: "sync",
			setup(context) {
				controller = new CanvasInteractionsController(Object.freeze({
					...context.capabilities.require(CANVAS_READ_CAPABILITY),
					...context.capabilities.require(BASE_IMAGE_READ_CAPABILITY),
					...context.capabilities.require(CORE_DIAGNOSTICS_CAPABILITY)
				}), context.tools, options, createCanvasInteractionBindings(options));
				context.disposables.add(controller);
				context.disposables.add(context.events.on("state:loaded", () => controller === null || controller === void 0 ? void 0 : controller.invalidateLifecycle("state-loaded")));
				return controller;
			},
			onInit() {
				controller === null || controller === void 0 || controller.refresh();
			},
			onImageLoaded() {
				controller === null || controller === void 0 || controller.invalidateLifecycle("image-replaced");
				controller === null || controller === void 0 || controller.refresh();
			},
			onImageCleared() {
				controller === null || controller === void 0 || controller.invalidateLifecycle("image-cleared");
			},
			onDispose() {
				controller === null || controller === void 0 || controller.dispose();
				controller = null;
			}
		});
	}

// dist/esm/presets/preset-support.js
	function createDomBinding(editor, ref) {
		return Object.freeze({
			ref,
			resolve: () => editor.requirePlugin(ref)
		});
	}
	function createCanvasBinding(editor, ref) {
		return Object.freeze({
			ref,
			resolve: () => editor.requirePlugin(ref)
		});
	}
	function createDomPlugin(factory, bindings) {
		if (!factory) return null;
		const plugin = factory(bindings);
		if (!plugin || plugin.ref.id !== "plugin:dom-controls" || plugin.ref.apiVersion !== "1.0.0") throw new TypeError("domControls must create the public DOM Controls Plugin with API version 1.0.0.");
		return plugin;
	}
	function createCanvasPlugin(factory, bindings) {
		if (!factory) return null;
		const plugin = factory(bindings);
		if (!plugin || plugin.ref.id !== "plugin:canvas-interactions" || plugin.ref.apiVersion !== "1.0.0") throw new TypeError("canvasInteractions must create the public Canvas Interactions Plugin with API version 1.0.0.");
		return plugin;
	}

// dist/esm/presets/full/index.js
	function createFullPreset(fabric, options = {}) {
		const editor = new ImageEditorCore(fabric, options.core);
		const definitions = {
			transform: transformPlugin(options.transform),
			history: historyPlugin(options.history),
			overlays: overlayFoundationPlugin(),
			masks: maskPlugin(options.masks),
			filters: filtersPlugin(options.filters),
			crop: cropPlugin(options.crop),
			mosaic: mosaicPlugin(options.mosaic),
			annotations: annotationFoundationPlugin(options.annotations),
			text: textAnnotationPlugin(options.text),
			shape: shapeAnnotationPlugin(options.shape),
			draw: drawAnnotationPlugin(options.draw),
			overlayState: overlayStatePlugin(options.overlayState)
		};
		const domBindings = Object.freeze({
			transform: createDomBinding(editor, transformPluginRef),
			history: createDomBinding(editor, historyPluginRef),
			overlays: createDomBinding(editor, overlayFoundationRef),
			masks: createDomBinding(editor, maskPluginRef),
			filters: createDomBinding(editor, filtersPluginRef),
			crop: createDomBinding(editor, cropPluginRef),
			mosaic: createDomBinding(editor, mosaicPluginRef),
			annotations: createDomBinding(editor, annotationFoundationRef),
			text: createDomBinding(editor, textAnnotationPluginRef),
			shape: createDomBinding(editor, shapeAnnotationPluginRef),
			draw: createDomBinding(editor, drawAnnotationPluginRef),
			overlayState: createDomBinding(editor, overlayStatePluginRef)
		});
		const canvasBindings = Object.freeze({
			overlays: createCanvasBinding(editor, overlayFoundationRef),
			mosaic: createCanvasBinding(editor, mosaicPluginRef),
			annotations: createCanvasBinding(editor, annotationFoundationRef),
			text: createCanvasBinding(editor, textAnnotationPluginRef),
			shape: createCanvasBinding(editor, shapeAnnotationPluginRef),
			draw: createCanvasBinding(editor, drawAnnotationPluginRef)
		});
		const domDefinition = createDomPlugin(options.domControls, domBindings);
		const canvasDefinition = createCanvasPlugin(options.canvasInteractions, canvasBindings);
		if (domDefinition && canvasDefinition) {
			const apis = editor.install(composePlugins({
				...definitions,
				canvasInteractions: canvasDefinition,
				domControls: domDefinition
			}));
			return Object.freeze({
				editor,
				...apis
			});
		}
		if (canvasDefinition) {
			const apis = editor.install(composePlugins({
				...definitions,
				canvasInteractions: canvasDefinition
			}));
			return Object.freeze({
				editor,
				...apis,
				domControls: null
			});
		}
		if (domDefinition) {
			const apis = editor.install(composePlugins({
				...definitions,
				domControls: domDefinition
			}));
			return Object.freeze({
				editor,
				...apis,
				canvasInteractions: null
			});
		}
		const apis = editor.install(composePlugins(definitions));
		return Object.freeze({
			editor,
			...apis,
			domControls: null,
			canvasInteractions: null
		});
	}

exports.ANNOTATION_AUTHORING_CAPABILITY = ANNOTATION_AUTHORING_CAPABILITY;
exports.ANNOTATION_CAPABILITY = ANNOTATION_CAPABILITY;
exports.AnnotationError = AnnotationError;
exports.AnnotationNotFoundError = AnnotationNotFoundError;
exports.AnnotationValidationError = AnnotationValidationError;
exports.BASE_IMAGE_INFO_CAPABILITY = BASE_IMAGE_INFO_CAPABILITY;
exports.BASE_IMAGE_READ_CAPABILITY = BASE_IMAGE_READ_CAPABILITY;
exports.CANVAS_READ_CAPABILITY = CANVAS_READ_CAPABILITY;
exports.CANVAS_RESIZE_CAPABILITY = CANVAS_RESIZE_CAPABILITY;
exports.CORE_API_VERSION = CORE_API_VERSION;
exports.CORE_DIAGNOSTICS_CAPABILITY = CORE_DIAGNOSTICS_CAPABILITY;
exports.CORE_PRESENTATION_CAPABILITY = CORE_PRESENTATION_CAPABILITY;
exports.CORE_STATUS_CAPABILITY = CORE_STATUS_CAPABILITY;
exports.CanvasInteractionsConfigurationError = CanvasInteractionsConfigurationError;
exports.CapabilityConflictError = CapabilityConflictError;
exports.CapabilityMissingError = CapabilityMissingError;
exports.CapabilityVersionError = CapabilityVersionError;
exports.CropError = CropError;
exports.CropIntegrationError = CropIntegrationError;
exports.CropSessionError = CropSessionError;
exports.CropValidationError = CropValidationError;
exports.DEFAULT_OVERLAY_STATE_LIMITS = DEFAULT_OVERLAY_STATE_LIMITS;
exports.DOCUMENT_MUTATION_CAPABILITY = DOCUMENT_MUTATION_CAPABILITY;
exports.DomControlsConfigurationError = DomControlsConfigurationError;
exports.EXPORT_CONTRIBUTION_CAPABILITY = EXPORT_CONTRIBUTION_CAPABILITY;
exports.FABRIC_RUNTIME_CAPABILITY = FABRIC_RUNTIME_CAPABILITY;
exports.FilterBakeValidationError = FilterBakeValidationError;
exports.FilterDefinitionError = FilterDefinitionError;
exports.FilterImplementationError = FilterImplementationError;
exports.FiltersPluginDisposedError = FiltersPluginDisposedError;
exports.FiltersPreviewMissingError = FiltersPreviewMissingError;
exports.GEOMETRY_MUTATION_CAPABILITY = GEOMETRY_MUTATION_CAPABILITY;
exports.HISTORY_CAPABILITY = HISTORY_CAPABILITY;
exports.IMAGE_RESOURCE_POLICY_CAPABILITY = IMAGE_RESOURCE_POLICY_CAPABILITY;
exports.ImageEditorCore = ImageEditorCore;
exports.MAX_SUPPORTED_FILTER_COUNT = MAX_SUPPORTED_FILTER_COUNT;
exports.MEMENTO_HISTORY_CAPABILITY = MEMENTO_HISTORY_CAPABILITY;
exports.MosaicError = MosaicError;
exports.MosaicIntegrationError = MosaicIntegrationError;
exports.MosaicSessionError = MosaicSessionError;
exports.MosaicValidationError = MosaicValidationError;
exports.OVERLAY_CAPABILITY = OVERLAY_CAPABILITY;
exports.OVERLAY_REGISTRATION_CAPABILITY = OVERLAY_REGISTRATION_CAPABILITY;
exports.OVERLAY_STATE_COORDINATE_SPACE = OVERLAY_STATE_COORDINATE_SPACE;
exports.OVERLAY_STATE_SCHEMA = OVERLAY_STATE_SCHEMA;
exports.OVERLAY_STATE_WIRE_VERSION = OVERLAY_STATE_WIRE_VERSION;
exports.OverlayRecoverableObjectError = OverlayRecoverableObjectError;
exports.OverlayStateCodecError = OverlayStateCodecError;
exports.OverlayStateIdConflictError = OverlayStateIdConflictError;
exports.OverlayStateImageMissingError = OverlayStateImageMissingError;
exports.OverlayStatePluginDisposedError = OverlayStatePluginDisposedError;
exports.OverlayStateValidationError = OverlayStateValidationError;
exports.PluginApiVersionError = PluginApiVersionError;
exports.PluginBatchInstallError = PluginBatchInstallError;
exports.PluginDefinitionAlreadyBoundError = PluginDefinitionAlreadyBoundError;
exports.PluginDefinitionConflictError = PluginDefinitionConflictError;
exports.PluginDependencyCycleError = PluginDependencyCycleError;
exports.PluginDependencyError = PluginDependencyError;
exports.PluginEngineVersionError = PluginEngineVersionError;
exports.PluginError = PluginError;
exports.PluginIdentityConflictError = PluginIdentityConflictError;
exports.PluginManifestError = PluginManifestError;
exports.PluginNotInstalledError = PluginNotInstalledError;
exports.PluginPermissionError = PluginPermissionError;
exports.PluginSetupError = PluginSetupError;
exports.RASTER_MUTATION_CAPABILITY = RASTER_MUTATION_CAPABILITY;
exports.RENDER_REQUEST_CAPABILITY = RENDER_REQUEST_CAPABILITY;
exports.SNAPSHOT_REGISTRATION_CAPABILITY = SNAPSHOT_REGISTRATION_CAPABILITY;
exports.SUPPORTED_FILTER_TYPES = SUPPORTED_FILTER_TYPES;
exports.VISIBLE_RASTER_BAKE_CAPABILITY = VISIBLE_RASTER_BAKE_CAPABILITY;
exports.annotationFoundationPlugin = annotationFoundationPlugin;
exports.annotationFoundationRef = annotationFoundationRef;
exports.areFilterDefinitionsEqual = areFilterDefinitionsEqual;
exports.canvasInteractionsPlugin = canvasInteractionsPlugin;
exports.canvasInteractionsPluginRef = canvasInteractionsPluginRef;
exports.captureOverlayStateBounds = captureOverlayStateBounds;
exports.composePlugins = composePlugins;
exports.coreOperationIds = coreOperationIds;
exports.createCapabilityToken = createCapabilityToken;
exports.createDisposable = createDisposable;
exports.createFullPreset = createFullPreset;
exports.cropOperationIds = cropOperationIds;
exports.cropPlugin = cropPlugin;
exports.cropPluginRef = cropPluginRef;
exports.definePlugin = definePlugin;
exports.definePluginRef = definePluginRef;
exports.disposeInReverseSync = disposeInReverseSync;
exports.domControlsPlugin = domControlsPlugin;
exports.domControlsPluginRef = domControlsPluginRef;
exports.drawAnnotationPlugin = drawAnnotationPlugin;
exports.drawAnnotationPluginRef = drawAnnotationPluginRef;
exports.filtersPlugin = filtersPlugin;
exports.filtersPluginRef = filtersPluginRef;
exports.historyOperationIds = historyOperationIds;
exports.historyPlugin = historyPlugin;
exports.historyPluginRef = historyPluginRef;
exports.isOverlayStateBoundsGeometry = isOverlayStateBoundsGeometry;
exports.isRuntimeIdentifier = isRuntimeIdentifier;
exports.isValidSemVer = isValidSemVer;
exports.maskPlugin = maskPlugin;
exports.maskPluginRef = maskPluginRef;
exports.mosaicOperationIds = mosaicOperationIds;
exports.mosaicPlugin = mosaicPlugin;
exports.mosaicPluginRef = mosaicPluginRef;
exports.normalizeFilterDefinitions = normalizeFilterDefinitions;
exports.objectPointToCanvas = objectPointToCanvas;
exports.observePromise = observePromise;
exports.overlayFoundationPlugin = overlayFoundationPlugin;
exports.overlayFoundationRef = overlayFoundationRef;
exports.overlayStatePlugin = overlayStatePlugin;
exports.overlayStatePluginRef = overlayStatePluginRef;
exports.restoreOverlayStateBounds = restoreOverlayStateBounds;
exports.shapeAnnotationPlugin = shapeAnnotationPlugin;
exports.shapeAnnotationPluginRef = shapeAnnotationPluginRef;
exports.textAnnotationPlugin = textAnnotationPlugin;
exports.textAnnotationPluginRef = textAnnotationPluginRef;
exports.transformPlugin = transformPlugin;
exports.transformPluginRef = transformPluginRef;
exports.validatePluginManifest = validatePluginManifest;
});
//# sourceMappingURL=image-editor.full.umd.js.map