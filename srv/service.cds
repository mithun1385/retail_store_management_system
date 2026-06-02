using { retailstore } from '../db/schema';

service RetailStoreService @(path:'/retail') {

    entity Customers as projection on retailstore.Customers;
    entity Products  as projection on retailstore.Products;
    entity Orders    as projection on retailstore.Orders;
    entity OrderItems as projection on retailstore.OrderItems;
    entity Inventory as projection on retailstore.Inventory;
    entity Payments  as projection on retailstore.Payments;
    entity Suppliers as projection on retailstore.Suppliers;

    // Actions
    action cancelOrder(orderId: UUID) returns Orders;
    action updateStock(productId: UUID, quantity: Integer) returns Products;
}
