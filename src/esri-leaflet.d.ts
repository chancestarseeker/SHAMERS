declare module "esri-leaflet" {
  import type { Layer, LayerOptions, LatLng } from "leaflet";

  interface FeatureLayerOptions extends LayerOptions {
    url: string;
    where?: string;
    fields?: string[];
    style?: () => Record<string, unknown>;
    minZoom?: number;
    maxZoom?: number;
  }

  interface FeatureLayerEvent {
    layer?: { feature?: { properties: Record<string, unknown> } };
    propagatedFrom?: { feature?: { properties: Record<string, unknown> } };
    latlng: LatLng;
  }

  interface FeatureLayerInstance extends Layer {
    on(event: string, handler: (e: FeatureLayerEvent) => void): this;
  }

  export function featureLayer(options: FeatureLayerOptions): FeatureLayerInstance;
}
