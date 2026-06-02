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
    "sap/m/Select",
    "sap/ui/core/Item",
    "sap/ui/layout/form/SimpleForm"
], function (Controller, Filter, FilterOperator, MessageToast, MessageBox,
             Dialog, Button, Input, Label, Select, Item, SimpleForm) {
    "use strict";

    return Controller.extend("retailstore.controller.Products", {

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        },

        onSearch: function (oEvent) {
            this._applyFilters(oEvent.getParameter("newValue"));
        },

        onCategoryFilter: function () {
            this._applyFilters(null);
        },

        _applyFilters: function (sSearch) {
            var oTable = this.byId("productsTable");
            var oBinding = oTable.getBinding("items");
            var aFilters = [];

            if (sSearch && sSearch.trim()) {
                aFilters.push(new Filter({
                    filters: [
                        new Filter("productName", FilterOperator.Contains, sSearch.trim()),
                        new Filter("category", FilterOperator.Contains, sSearch.trim())
                    ],
                    and: false
                }));
            }

            var sCategory = this.byId("categoryFilter").getSelectedKey();
            if (sCategory) {
                aFilters.push(new Filter("category", FilterOperator.EQ, sCategory));
            }

            oBinding.filter(aFilters.length > 1
                ? [new Filter({ filters: aFilters, and: true })]
                : aFilters);
        },

        onSelectionChange: function () {
            var bSelected = this.byId("productsTable").getSelectedItems().length > 0;
            this.byId("editProductBtn").setEnabled(bSelected);
            this.byId("deleteProductBtn").setEnabled(bSelected);
        },

        onAddProduct: function () {
            this._openDialog(null);
        },

        onEditProduct: function () {
            var oItem = this.byId("productsTable").getSelectedItems()[0];
            if (oItem) this._openDialog(oItem.getBindingContext().getPath());
        },

        _openDialog: function (sPath) {
            var oModel = this.getView().getModel();
            var bCreate = !sPath;
            var oData = bCreate ? {} : oModel.getProperty(sPath);

            var oNameInput  = new Input({ value: oData.productName || "" });
            var oCatSelect  = new Select({
                selectedKey: oData.category || "",
                items: ["Electronics","Clothing","Home & Garden","Sports","Books"].map(
                    c => new Item({ key: c, text: c })
                )
            });
            var oPriceInput = new Input({ value: oData.price || "", type: "Number" });
            var oStockInput = new Input({ value: oData.stockQuantity || "", type: "Number" });

            var oForm = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "Product Name *" }), oNameInput,
                    new Label({ text: "Category" }), oCatSelect,
                    new Label({ text: "Price (USD) *" }), oPriceInput,
                    new Label({ text: "Stock Quantity" }), oStockInput
                ]
            });

            var that = this;
            var oDialog = new Dialog({
                title: bCreate ? "Add Product" : "Edit Product",
                content: [oForm],
                beginButton: new Button({
                    text: bCreate ? "Create" : "Save",
                    type: "Emphasized",
                    press: function () {
                        var sName = oNameInput.getValue().trim();
                        var nPrice = parseFloat(oPriceInput.getValue());
                        if (!sName || isNaN(nPrice)) {
                            MessageToast.show("Name and valid Price are required.");
                            return;
                        }
                        if (bCreate) {
                            oModel.bindList("/Products").create({
                                productName:   sName,
                                category:      oCatSelect.getSelectedKey(),
                                price:         nPrice,
                                stockQuantity: parseInt(oStockInput.getValue()) || 0
                            });
                            MessageToast.show("Product created.");
                        } else {
                            oModel.setProperty(sPath + "/productName",   sName);
                            oModel.setProperty(sPath + "/category",      oCatSelect.getSelectedKey());
                            oModel.setProperty(sPath + "/price",         nPrice);
                            oModel.setProperty(sPath + "/stockQuantity", parseInt(oStockInput.getValue()) || 0);
                            oModel.submitBatch("$auto").then(() => MessageToast.show("Product updated."));
                        }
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

        onDeleteProduct: function () {
            var oItem = this.byId("productsTable").getSelectedItems()[0];
            if (!oItem) return;
            var oCtx = oItem.getBindingContext();
            MessageBox.confirm("Delete product '" + oCtx.getProperty("productName") + "'?", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        oCtx.delete("$auto")
                            .then(() => MessageToast.show("Product deleted."))
                            .catch(e => MessageBox.error(e.message || "Delete failed."));
                    }
                }
            });
        }
    });
});
