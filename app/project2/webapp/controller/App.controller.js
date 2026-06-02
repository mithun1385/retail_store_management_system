sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
    "use strict";
    return Controller.extend("retailstore.controller.App", {
        onNavToDashboard: function () {
            this.getOwnerComponent().getRouter().navTo("dashboard");
        }
    });
});
