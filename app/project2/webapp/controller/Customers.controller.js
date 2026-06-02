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

    return Controller.extend("retailstore.controller.Customers", {

        onNavBack: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        },

        onSearch: function (oEvent) {
            var sQuery = oEvent.getParameter("newValue");
            var oTable = this.byId("customersTable");
            var oBinding = oTable.getBinding("items");
            var aFilters = [];
            if (sQuery) {
                aFilters = [new Filter({
                    filters: [
                        new Filter("customerName", FilterOperator.Contains, sQuery),
                        new Filter("email", FilterOperator.Contains, sQuery)
                    ],
                    and: false
                })];
            }
            oBinding.filter(aFilters);
        },

        onUpdateFinished: function (oEvent) {
            var iTotalItems = oEvent.getParameter("total");
            this.byId("customerCount").setText(iTotalItems + " customer(s)");
        },

        onSelectionChange: function () {
            var oTable = this.byId("customersTable");
            var bSelected = oTable.getSelectedItems().length > 0;
            this.byId("deleteCustomerBtn").setEnabled(bSelected);
            this.byId("editCustomerBtn").setEnabled(bSelected);
        },

        onItemPress: function (oEvent) {
            var oItem = oEvent.getSource();
            var sPath = oItem.getBindingContext().getPath();
            var oCtx = oItem.getBindingContext();
            MessageToast.show("Customer: " + oCtx.getProperty("customerName"));
        },

        onAddCustomer: function () {
            this._openCustomerDialog(null);
        },

        onEditCustomer: function () {
            var oTable = this.byId("customersTable");
            var oSelectedItem = oTable.getSelectedItems()[0];
            if (oSelectedItem) {
                var sPath = oSelectedItem.getBindingContext().getPath();
                this._openCustomerDialog(sPath);
            }
        },

        _openCustomerDialog: function (sPath) {
            var oModel = this.getView().getModel();
            var bCreate = !sPath;

            // Initial values
            var oData = bCreate ? {} : this.getView().getModel().getProperty(sPath);

            var oNameInput    = new Input({ id: "dlgCustName",    value: oData.customerName || "" });
            var oEmailInput   = new Input({ id: "dlgCustEmail",   value: oData.email || "",   type: "Email" });
            var oPhoneInput   = new Input({ id: "dlgCustPhone",   value: oData.phone || "" });
            var oAddressInput = new Input({ id: "dlgCustAddress", value: oData.address || "" });

            var oForm = new SimpleForm({
                editable: true,
                content: [
                    new Label({ text: "Name *", labelFor: "dlgCustName" }), oNameInput,
                    new Label({ text: "Email *", labelFor: "dlgCustEmail" }), oEmailInput,
                    new Label({ text: "Phone", labelFor: "dlgCustPhone" }), oPhoneInput,
                    new Label({ text: "Address", labelFor: "dlgCustAddress" }), oAddressInput
                ]
            });

            var that = this;
            var oDialog = new Dialog({
                title: bCreate ? "Add Customer" : "Edit Customer",
                content: [oForm],
                beginButton: new Button({
                    text: bCreate ? "Create" : "Save",
                    type: "Emphasized",
                    press: function () {
                        var sName    = oNameInput.getValue().trim();
                        var sEmail   = oEmailInput.getValue().trim();
                        var sPhone   = oPhoneInput.getValue().trim();
                        var sAddress = oAddressInput.getValue().trim();

                        if (!sName || !sEmail) {
                            MessageToast.show("Name and Email are required.");
                            return;
                        }

                        if (bCreate) {
                            var oListBinding = oModel.bindList("/Customers");
                            oListBinding.create({
                                customerName: sName,
                                email: sEmail,
                                phone: sPhone,
                                address: sAddress
                            });
                            MessageToast.show("Customer created.");
                        } else {
                            var oCtx = oModel.createBindingContext(sPath);
                            oModel.setProperty(sPath + "/customerName", sName);
                            oModel.setProperty(sPath + "/email", sEmail);
                            oModel.setProperty(sPath + "/phone", sPhone);
                            oModel.setProperty(sPath + "/address", sAddress);
                            oModel.submitBatch("$auto").then(function () {
                                MessageToast.show("Customer updated.");
                            });
                        }
                        oDialog.close();
                        oDialog.destroy();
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

        onDeleteCustomer: function () {
            var oTable = this.byId("customersTable");
            var oSelectedItem = oTable.getSelectedItems()[0];
            if (!oSelectedItem) return;

            var oCtx = oSelectedItem.getBindingContext();
            var sName = oCtx.getProperty("customerName");

            MessageBox.confirm("Delete customer '" + sName + "'?", {
                onClose: function (sAction) {
                    if (sAction === MessageBox.Action.OK) {
                        oCtx.delete("$auto").then(function () {
                            MessageToast.show("Customer deleted.");
                        }).catch(function (oErr) {
                            MessageBox.error(oErr.message || "Delete failed.");
                        });
                    }
                }
            });
        }
    });
});
