sap.ui.define(["sap/ui/core/mvc/Controller"], function (Controller) {
    "use strict";
    return Controller.extend("retailstore.controller.Dashboard", {
        onNav: function (sRoute) {
            this.getOwnerComponent().getRouter().navTo(sRoute);
        }
    });
});
