export const REGISTRY_URL = "https://registry.npmjs.org/";
export const CLOUDGLIDE_PACKAGE_NAME = "@cloudglide3/cloudglide";

export const CLOUDGLIDE_CONTROLLER_PACKAGE_NAME =
	"@cloudglide3/cloudglide-controller";
export const CLOUDGLIDE_CONTROLLER_PINNED_MAJOR_VERSION = "0";

export const CLOUDGLIDE_UTILS_PACKAGE_NAME = "@cloudglide3/cloudglide-utils";
export const CLOUDGLIDE_UTILS_PINNED_MAJOR_VERSION = "0";

export const EPOXY_TRANSPORT_PACKAGE_NAME = "@mercuryworkshop/epoxy-transport";
export const EPOXY_TRANSPORT_PINNED_MAJOR_VERSION = "3";

export const LIBCURL_TRANSPORT_PACKAGE_NAME =
	"@mercuryworkshop/libcurl-transport";
export const LIBCURL_TRANSPORT_PINNED_MAJOR_VERSION = "2";

export type TransportOptions = "epoxy" | "libcurl" | "bare";

export type BootstrapOptions = {
	transport: TransportOptions;
	swPath: string;

	wispPath: string;

	cloudglideBundlePath: string;
	cloudglideWasmPath: string;
	cloudglideUtilsBundlePath: string;

	epoxyClientPath: string;
	libcurlClientPath: string;
	bareClientPath: string;
	cloudglideControllerApiPath: string;
	cloudglideControllerInjectPath: string;
	cloudglideControllerSwPath: string;

	bootstrapApiPath: string;
	bootstrapInitPath: string;

	cloudglideVersionPin?: string;
	cloudglideControllerVersionPin?: string;
	cloudglideUtilsVersionPin?: string;
	epoxyTransportVersionPin?: string;
	libcurlTransportVersionPin?: string;
	bareTransportVersionPin?: string;
};

export const defaultConfig: Partial<BootstrapOptions> = {
	transport: "libcurl",
	swPath: "/sw.js",
	wispPath: "/wisp/",

	epoxyClientPath: "/clients/epoxy-client.js",
	libcurlClientPath: "/clients/libcurl-client.js",
	bareClientPath: "/clients/bare-client.js",
	bootstrapInitPath: "/bootstrap-init.js",

	cloudglideControllerApiPath: "/controller/controller.api.js",
	cloudglideControllerInjectPath: "/controller/controller.inject.js",
	cloudglideControllerSwPath: "/controller/controller.sw.js",
	cloudglideBundlePath: "/cloudglide/cloudglide.js",
	cloudglideWasmPath: "/cloudglide/cloudglide.wasm",
	cloudglideUtilsBundlePath: "/cloudglide/cloudglide-utils.js",
};
