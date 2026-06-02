sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/m/Dialog",
    "sap/m/Button",
    "sap/m/Input",
    "sap/m/Label",
    "sap/ui/layout/form/SimpleForm"
], function (Controller, MessageToast, MessageBox, Dialog, Button, Input, Label, SimpleForm) {
    "use strict";
    return Controller.extend("retailstore.controller.Inventory", {
        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        },

        onSelectionChange: function () {},

        onUpdateStock: function () {
            var oItem = this.byId("inventoryTable").getSelectedItems()[0];
            var sProductId = oItem ? oItem.getBindingContext().getProperty("product_ID") : "";

            var oProductIdInput = new Input({ value: sProductId, placeholder: "Product UUID" });
            var oQtyInput = new Input({ type: "Number", placeholder: "New quantity" });

            var oForm = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "Product ID *" }), oProductIdInput,
                    new Label({ text: "New Stock Qty *" }), oQtyInput
                ]
            });

            var oModel = this.getView().getModel();
            var oDialog = new Dialog({
                title: "Update Stock",
                content: [oForm],
                beginButton: new Button({
                    text: "Update", type: "Emphasized",
                    press: function () {
                        var sProdId = oProductIdInput.getValue().trim();
                        var nQty = parseInt(oQtyInput.getValue());
                        if (!sProdId || isNaN(nQty) || nQty < 0) {
                            MessageToast.show("Valid Product ID and non-negative quantity required.");
                            return;
                        }
                        var oAction = oModel.bindContext("/updateStock(...)");
                        oAction.setParameter("productId", sProdId);
                        oAction.setParameter("quantity", nQty);
                        oAction.execute("$auto").then(function () {
                            MessageToast.show("Stock updated successfully.");
                        }).catch(function (oErr) {
                            MessageBox.error(oErr.message || "Update failed.");
                        });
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
        }
    });
});
