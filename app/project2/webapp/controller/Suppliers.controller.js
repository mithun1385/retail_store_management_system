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
    "sap/ui/layout/form/SimpleForm"
], function (Controller, Filter, FilterOperator, MessageToast, MessageBox,
             Dialog, Button, Input, Label, SimpleForm) {
    "use strict";
    return Controller.extend("retailstore.controller.Suppliers", {
        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        },
        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            var oBinding = this.byId("suppliersTable").getBinding("items");
            var aFilters = [];
            if (sQuery) {
                aFilters = [new Filter({
                    filters: [
                        new Filter("supplierName", FilterOperator.Contains, sQuery),
                        new Filter("email", FilterOperator.Contains, sQuery)
                    ],
                    and: false
                })];
            }
            oBinding.filter(aFilters);
        },
        onSelectionChange: function () {
            var bSelected = this.byId("suppliersTable").getSelectedItems().length > 0;
            this.byId("editSupplierBtn").setEnabled(bSelected);
            this.byId("deleteSupplierBtn").setEnabled(bSelected);
        },
        onAddSupplier: function () { this._openDialog(null); },
        onEditSupplier: function () {
            var oItem = this.byId("suppliersTable").getSelectedItems()[0];
            if (oItem) this._openDialog(oItem.getBindingContext().getPath());
        },
        _openDialog: function (sPath) {
            var oModel = this.getView().getModel();
            var bCreate = !sPath;
            var oData = bCreate ? {} : oModel.getProperty(sPath);

            var oNameInput  = new Input({ value: oData.supplierName || "" });
            var oEmailInput = new Input({ value: oData.email || "", type: "Email" });
            var oPhoneInput = new Input({ value: oData.phone || "" });
            var oAddrInput  = new Input({ value: oData.address || "" });

            var oForm = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "Supplier Name *" }), oNameInput,
                    new Label({ text: "Email *" }), oEmailInput,
                    new Label({ text: "Phone" }), oPhoneInput,
                    new Label({ text: "Address" }), oAddrInput
                ]
            });

            var oDialog = new Dialog({
                title: bCreate ? "Add Supplier" : "Edit Supplier",
                content: [oForm],
                beginButton: new Button({
                    text: bCreate ? "Create" : "Save",
                    type: "Emphasized",
                    press: function () {
                        var sName = oNameInput.getValue().trim();
                        var sEmail = oEmailInput.getValue().trim();
                        if (!sName || !sEmail) { MessageToast.show("Name and Email required."); return; }
                        if (bCreate) {
                            oModel.bindList("/Suppliers").create({
                                supplierName: sName, email: sEmail,
                                phone: oPhoneInput.getValue().trim(),
                                address: oAddrInput.getValue().trim()
                            });
                            MessageToast.show("Supplier created.");
                        } else {
                            oModel.setProperty(sPath + "/supplierName", sName);
                            oModel.setProperty(sPath + "/email", sEmail);
                            oModel.setProperty(sPath + "/phone", oPhoneInput.getValue().trim());
                            oModel.setProperty(sPath + "/address", oAddrInput.getValue().trim());
                            oModel.submitBatch("$auto").then(() => MessageToast.show("Supplier updated."));
                        }
                        oDialog.close(); oDialog.destroy();
                    }
                }),
                endButton: new Button({ text: "Cancel", press: function () { oDialog.close(); oDialog.destroy(); } })
            });
            this.getView().addDependent(oDialog);
            oDialog.open();
        },
        onDeleteSupplier: function () {
            var oItem = this.byId("suppliersTable").getSelectedItems()[0];
            if (!oItem) return;
            var oCtx = oItem.getBindingContext();
            MessageBox.confirm("Delete supplier '" + oCtx.getProperty("supplierName") + "'?", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        oCtx.delete("$auto")
                            .then(() => MessageToast.show("Supplier deleted."))
                            .catch(e => MessageBox.error(e.message || "Delete failed."));
                    }
                }
            });
        }
    });
});
