/**
 * @property {number} layer       - Layer index (1-based)
 * @property {number} ai          - Distance of layer centroid from panel mid-depth, mm
 * @property {number} Ei          - Modulus of elasticity used for this layer, MPa
 * @property {number} Gi          - Shear modulus used for this layer, MPa
 * @property {number} I_own       - Own moment of inertia of the layer (beff*ti^3/12), mm^4
 * @property {number} I_parallel  - Parallel-axis contribution (beff*ti*ai^2, or gammai * that), mm^4
 * @property {number} EIi         - Layer's contribution to EIeff, N.mm^2/m
 * @property {number} [gammaI]    - Gamma factor (Gamma method only, parallel layers)
 * @property {string} role        - 'parallel' | 'cross' (informational, mainly for Gamma method)
 */
class CLTLayerPropertiesType {
    constructor({
        layer,
        ai,
        Ei,
        Gi,
        I_own,
        I_parallel,
        EIi,
        gammaI = null,
        role = null,
    } = {}) {
        this.layer = layer;
        this.ai = ai;
        this.Ei = Ei;
        this.Gi = Gi;
        this.I_own = I_own;
        this.I_parallel = I_parallel;
        this.EIi = EIi;
        this.gammaI = gammaI;
        this.role = role;
    }
}
