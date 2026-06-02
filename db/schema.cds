namespace retailstore;
using { cuid } from '@sap/cds/common';

entity Customers : cuid {
    customerName : String(100);
    email        : String(100);
    phone        : String(20);
    address      : String(255);

    orders       : Composition of many Orders
                       on orders.customer = $self;  // Owner → Child
}

entity Products : cuid {
    productName   : String(100);
    category      : String(50);
    price         : Decimal(10,2);
    stockQuantity : Integer;

    orderItems    : Association to many OrderItems  // Not owned, just linked
                        on orderItems.product = $self;
    inventory     : Composition of many Inventory   // Product owns its inventory
                        on inventory.product = $self;
}

entity Orders : cuid {
    orderDate   : Date;
    status      : String(30);
    totalAmount : Decimal(10,2);

    customer    : Association to Customers;
    orderItems  : Composition of many OrderItems    // Order owns its items
                      on orderItems.order = $self;
    payments    : Composition of many Payments      // Order owns its payments
                      on payments.order = $self;
}

entity OrderItems : cuid {
    quantity  : Integer;
    itemPrice : Decimal(10,2);

    order     : Association to Orders;
    product   : Association to Products;
}

entity Inventory : cuid {
    availableStock : Integer;
    updatedDate    : Date;
    supplier       : Association to Suppliers;  // linked supplier

    product        : Association to Products;
}

entity Payments : cuid {
    paymentAmount  : Decimal(10,2);
    paymentMethod  : String(50);
    paymentStatus  : String(30);
    paymentDate    : Date;

    order          : Association to Orders;
}

entity Suppliers : cuid {
    supplierName : String(100);
    email        : String(100);
    phone        : String(20);
    address      : String(255);

    inventory    : Association to many Inventory    // Supplier linked to Inventory
                       on inventory.supplier = $self;
}