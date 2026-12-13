declare module "react-barcode" {
  import * as React from "react";
  export interface BarcodeProps {
    value: string;
    format?: string;
    width?: number;
    height?: number;
    displayValue?: boolean;
    fontSize?: number;
    margin?: number;
    background?: string;
    lineColor?: string;
  }
  const Barcode: React.ComponentType<BarcodeProps>;
  export default Barcode;
}
