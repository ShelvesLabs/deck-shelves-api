// The package's version is put in at build time.
declare const __PACKAGE_VERSION__: string;

// A patch release changes the client, never the shapes, so it builds against its minor's
// contract.
export const CONTRACT_VERSION: string = __PACKAGE_VERSION__.replace(/^(\d+\.\d+)\.\d+$/, "$1.0");
