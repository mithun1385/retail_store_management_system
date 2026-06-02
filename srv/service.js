const cds = require('@sap/cds');

module.exports = cds.service.impl(async function () {
    const { Customers, Products, Orders, OrderItems, Inventory, Payments, Suppliers } = this.entities;

    // ─── READ HOOKS ────────────────────────────────────────────────────────────

    // Before reading Orders – log for audit
    this.before('READ', Orders, (req) => {
        console.log(`[Audit] Orders READ requested by: ${req.user?.id ?? 'anonymous'}`);
    });

    // After reading Products – enrich with stock status label
    this.after('READ', Products, (products) => {
        const items = Array.isArray(products) ? products : [products];
        items.forEach(p => {
            if (p && p.stockQuantity !== undefined) {
                if (p.stockQuantity === 0)       p.stockStatus = 'Out of Stock';
                else if (p.stockQuantity < 20)   p.stockStatus = 'Low Stock';
                else if (p.stockQuantity < 50)   p.stockStatus = 'Limited';
                else                              p.stockStatus = 'In Stock';
            }
        });
    });

    // ─── CREATE HOOKS ───────────────────────────────────────────────────────────

    // Before creating an Order – validate customer exists and set orderDate if missing
    this.before('CREATE', Orders, async (req) => {
        const order = req.data;

        if (!order.orderDate) {
            order.orderDate = new Date().toISOString().split('T')[0];
        }

        if (!order.status) {
            order.status = 'pending';
        }

        if (order.customer_ID) {
            const customer = await SELECT.one.from(Customers).where({ ID: order.customer_ID });
            if (!customer) {
                req.error(404, `Customer with ID ${order.customer_ID} not found.`);
            }
        }
    });

    // Before creating a Payment – validate order exists
    this.before('CREATE', Payments, async (req) => {
        const payment = req.data;
        if (!payment.paymentDate) {
            payment.paymentDate = new Date().toISOString().split('T')[0];
        }
        if (!payment.paymentStatus) {
            payment.paymentStatus = 'pending';
        }
        if (payment.order_ID) {
            const order = await SELECT.one.from(Orders).where({ ID: payment.order_ID });
            if (!order) {
                req.error(404, `Order with ID ${payment.order_ID} does not exist.`);
            }
        }
    });

    // Before creating OrderItem – validate product stock
    this.before('CREATE', OrderItems, async (req) => {
        const item = req.data;
        if (item.product_ID && item.quantity) {
            const product = await SELECT.one.from(Products).where({ ID: item.product_ID });
            if (!product) {
                req.error(404, `Product ${item.product_ID} not found.`);
                return;
            }
            if (product.stockQuantity < item.quantity) {
                req.error(400, `Insufficient stock for product "${product.productName}". Available: ${product.stockQuantity}, Requested: ${item.quantity}`);
            }
        }
    });

    // ─── UPDATE HOOKS ───────────────────────────────────────────────────────────

    // Validate status transitions on Order update
    const VALID_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    this.before('UPDATE', Orders, (req) => {
        if (req.data.status && !VALID_STATUSES.includes(req.data.status)) {
            req.error(400, `Invalid order status: "${req.data.status}". Must be one of: ${VALID_STATUSES.join(', ')}`);
        }
    });

    // ─── DELETE HOOKS ───────────────────────────────────────────────────────────

    // Prevent deleting customers with active orders
    this.before('DELETE', Customers, async (req) => {
        const customerId = req.params[0]?.ID ?? req.params[0];
        if (customerId) {
            const activeOrders = await SELECT.from(Orders)
                .where({ customer_ID: customerId })
                .and({ status: { '!=': 'cancelled' } });
            if (activeOrders.length > 0) {
                req.error(409, `Cannot delete customer – they have ${activeOrders.length} active order(s). Cancel orders first.`);
            }
        }
    });

    // ─── CUSTOM ACTIONS ─────────────────────────────────────────────────────────

    // cancelOrder action
    this.on('cancelOrder', async (req) => {
        const { orderId } = req.data;
        if (!orderId) {
            req.error(400, 'orderId is required.');
            return;
        }

        const order = await SELECT.one.from(Orders).where({ ID: orderId });
        if (!order) {
            req.error(404, `Order ${orderId} not found.`);
            return;
        }

        if (order.status === 'delivered') {
            req.error(409, `Cannot cancel a delivered order.`);
            return;
        }

        if (order.status === 'cancelled') {
            req.error(409, `Order is already cancelled.`);
            return;
        }

        await UPDATE(Orders).set({ status: 'cancelled' }).where({ ID: orderId });
        return await SELECT.one.from(Orders).where({ ID: orderId });
    });

    // updateStock action
    this.on('updateStock', async (req) => {
        const { productId, quantity } = req.data;
        if (!productId || quantity === undefined) {
            req.error(400, 'productId and quantity are required.');
            return;
        }
        if (quantity < 0) {
            req.error(400, 'Quantity cannot be negative.');
            return;
        }

        const product = await SELECT.one.from(Products).where({ ID: productId });
        if (!product) {
            req.error(404, `Product ${productId} not found.`);
            return;
        }

        await UPDATE(Products).set({ stockQuantity: quantity }).where({ ID: productId });

        // Also update related Inventory records
        await UPDATE(Inventory)
            .set({ availableStock: quantity, updatedDate: new Date().toISOString().split('T')[0] })
            .where({ product_ID: productId });

        return await SELECT.one.from(Products).where({ ID: productId });
    });
});
