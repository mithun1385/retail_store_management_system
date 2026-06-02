sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator"
], function (Controller, Filter, FilterOperator) {
    "use strict";
    return Controller.extend("retailstore.controller.Payments", {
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
            var oBinding = this.byId("paymentsTable").getBinding("items");
            var aFilters = [];
            if (sSearch && sSearch.trim()) {
                aFilters.push(new Filter({
                    filters: [
                        new Filter("paymentMethod", FilterOperator.Contains, sSearch.trim()),
                        new Filter("paymentStatus", FilterOperator.Contains, sSearch.trim())
                    ],
                    and: false
                }));
            }
            var sStatus = this.byId("statusFilter").getSelectedKey();
            if (sStatus) {
                aFilters.push(new Filter("paymentStatus", FilterOperator.EQ, sStatus));
            }
            oBinding.filter(aFilters.length > 1 ? [new Filter({ filters: aFilters, and: true })] : aFilters);
        }
    });
});
