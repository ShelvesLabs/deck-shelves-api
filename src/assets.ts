// Asset URLs: where each artwork of a game can be loaded from, in order.

/** An artwork of a game; `getAssetUrls` takes one. */
export type AssetType =
  | "hero"
  | "heroBlur"
  | "portrait"
  | "landscape"
  | "logo"
  | "icon"
  | "storeBackground";

export interface AssetsApi {
  /** An app's URLs for one asset, in order: local Steam cache, custom images, CDN. */
  getAssetUrls(appid: number, type: AssetType): string[];
}
