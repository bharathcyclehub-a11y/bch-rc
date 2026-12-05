/**
 * Amazon Selling Partner API (SP-API) Type Definitions
 */

export interface AmazonSpApiConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  marketplaceId: string;
  endpoint?: string;
}

export interface AmazonOrder {
  AmazonOrderId: string;
  PurchaseDate: string;
  LastUpdateDate: string;
  OrderStatus: "Pending" | "Unshipped" | "PartiallyShipped" | "Shipped" | "Canceled" | "InvoiceUnconfirmed";
  FulfillmentChannel: "MFN" | "AFN"; // MFN = Merchant (Easy Ship / Self Ship), AFN = Amazon (FBA)
  SalesChannel?: string;
  ShipServiceLevel?: string;
  OrderTotal?: {
    CurrencyCode: string;
    Amount: string;
  };
  NumberOfItemsShipped: number;
  NumberOfItemsUnshipped: number;
  PaymentMethod?: "COD" | "CVS" | "Other" | string;
  PaymentMethodDetails?: string[];
  MarketplaceId: string;
  ShipmentServiceLevelCategory?: string;
  EasyShipShipmentStatus?: string;
  BuyerInfo?: {
    BuyerEmail?: string;
    BuyerName?: string;
    BuyerCounty?: string;
  };
  ShippingAddress?: {
    Name?: string;
    AddressLine1?: string;
    AddressLine2?: string;
    AddressLine3?: string;
    City?: string;
    County?: string;
    District?: string;
    StateOrRegion?: string;
    PostalCode?: string;
    CountryCode?: string;
    Phone?: string;
  };
}

export interface AmazonOrderItem {
  OrderItemId: string;
  ASIN: string;
  SellerSKU: string;
  Title: string;
  QuantityOrdered: number;
  QuantityShipped: number;
  ItemPrice?: {
    CurrencyCode: string;
    Amount: string;
  };
  ShippingPrice?: {
    CurrencyCode: string;
    Amount: string;
  };
  ItemTax?: {
    CurrencyCode: string;
    Amount: string;
  };
  PromotionDiscount?: {
    CurrencyCode: string;
    Amount: string;
  };
}

export interface GetOrdersResponse {
  payload?: {
    Orders?: AmazonOrder[];
    NextToken?: string;
    CreatedBefore?: string;
    LastUpdatedBefore?: string;
  };
  errors?: Array<{
    code: string;
    message: string;
    details?: string;
  }>;
}

export interface GetOrderItemsResponse {
  payload?: {
    OrderItems?: AmazonOrderItem[];
    AmazonOrderId: string;
    NextToken?: string;
  };
  errors?: Array<{
    code: string;
    message: string;
    details?: string;
  }>;
}
