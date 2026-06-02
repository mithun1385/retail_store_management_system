sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/m/DatePicker",
    "sap/ui/layout/form/SimpleForm"
], function (Controller, Filter, FilterOperator, MessageToast, MessageBox,
             Dialog, Button, Input, Label, DatePicker, SimpleForm) {
    "use strict";

    return Controller.extend("retailstore.controller.Orders", {

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        },

        onSearch: function (oEvent) {
            this._applyFilters(oEvent.getParameter("newValue"));
        },

        onStatusFilter: function () {
            this._applyFilters(null);
        },

        _applyFilters: function (sSearch) {
            var oBinding = this.byId("ordersTable").getBinding("items");
            var aFilters = [];
            if (sSearch && sSearch.trim()) {
                aFilters.push(new Filter("status", FilterOperator.Contains, sSearch.trim()));
            }
            var sStatus = this.byId("statusFilter").getSelectedKey();
            if (sStatus) {
                aFilters.push(new Filter("status", FilterOperator.EQ, sStatus));
            }
            oBinding.filter(aFilters.length > 1 ? [new Filter({ filters: aFilters, and: true })] : aFilters);
        },

        onSelectionChange: function () {
            var bSelected = this.byId("ordersTable").getSelectedItems().length > 0;
            this.byId("cancelOrderBtn").setEnabled(bSelected);
        },

        onAddOrder: function () {
            var oNameInput   = new Input({ placeholder: "Customer ID" });
            var oDatePicker  = new DatePicker({ valueFormat: "yyyy-MM-dd", displayFormat: "mediumDate" });
            var oAmountInput = new Input({ placeholder: "0.00", type: "Number" });

            var oForm = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "Customer ID *" }), oNameInput,
                    new Label({ text: "Order Date *" }), oDatePicker,
                    new Label({ text: "Total Amount" }), oAmountInput
                ]
            });

            var oModel = this.getView().getModel();
            var oDialog = new Dialog({
                title: "New Order",
                content: [oForm],
                beginButton: new Button({
                    text: "Create", type: "Emphasized",
                    press: function () {
                        var sCustId = oNameInput.getValue().trim();
                        var sDate   = oDatePicker.getValue();
                        if (!sCustId || !sDate) {
                            MessageToast.show("Customer ID and Date are required.");
                            return;
                        }
                        oModel.bindList("/Orders").create({
                            customer_ID: sCustId,
                            orderDate:   sDate,
                            status:      "pending",
                            totalAmount: parseFloat(oAmountInput.getValue()) || 0
                        });
                        MessageToast.show("Order created.");
                        oDialog.close(); oDialog.destroy();
                    }
                }),
                endButton: new Button({
                    text: "Cancel",
                    press: function () { oDialog.close(); oDialog.destroy(); }
                })
            });
            this.getView().addDependent(oDialog);
            oDialog.open();
        },

        onCancelOrder: function () {
            var oItem = this.byId("ordersTable").getSelectedItems()[0];
            if (!oItem) return;
            var oCtx = oItem.getBindingContext();
            var sOrderId = oCtx.getProperty("ID");
            var sStatus  = oCtx.getProperty("status");

            if (sStatus === "delivered" || sStatus === "cancelled") {
                MessageBox.warning("Cannot cancel an order that is already '" + sStatus + "'.");
                return;
            }

            MessageBox.confirm("Cancel order " + sOrderId.substring(0, 8) + "…?", {
                onClose: function (sAction) {
                    if (sAction !== MessageBox.Action.OK) return;
                    // Call backend action cancelOrder
                    var oModel = oCtx.getModel();
                    var oAction = oModel.bindContext("/cancelOrder(...)");
                    oAction.setParameter("orderId", sOrderId);
                    oAction.execute("$auto").then(function () {
                        MessageToast.show("Order cancelled successfully.");
                    }).catch(function (oErr) {
                        MessageBox.error(oErr.message || "Cancel failed.");
                    });
                }
            });
        }
    });
});
