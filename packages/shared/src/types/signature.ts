/**
 * A signature made in the app, for any form that needs one. The server turns it into a
 * PNG with a clear background (see the backend's signature_image_service); an uploaded
 * picture is sent as a file instead.
 */

/** One pen stroke: the points the finger, stylus or mouse passed through, in pad pixels. */
export type SignatureStroke = [number, number][];

export type SignatureStyle = "flowing" | "elegant" | "simple";

export interface DrawnSignature {
  mode: "draw";
  /** The pad's size when it was drawn, so the strokes can be scaled. */
  width: number;
  height: number;
  strokes: SignatureStroke[];
}

export interface TypedSignature {
  mode: "type";
  text: string;
  style: SignatureStyle;
}

export type SignatureDraft = DrawnSignature | TypedSignature;
