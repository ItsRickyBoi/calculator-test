/**
 * @property {'shear-analogy'|'gamma'} method
 * @property {CLTLayerPropertiesType[]} layerProperties
 * @property {number} EIeff          - Effective bending stiffness, N.mm^2/m
 * @property {number} totalThickness - Sum of all layer thicknesses, mm
 * @property {boolean} isValid
 * @property {string[]} warnings
 */
class PanelPropertiesType {
    constructor({
        method = null,
        layerProperties = [],
        EIeff = 0,
        totalThickness = 0,
        isValid = false,
        warnings = [],
    } = {}) {
        this.method = method;
        this.layerProperties = layerProperties;
        this.EIeff = EIeff;
        this.totalThickness = totalThickness;
        this.isValid = isValid;
        this.warnings = warnings;
    }
}
