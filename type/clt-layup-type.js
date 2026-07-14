/**
 * @property {string} name
 * @property {CLTLayerType[]} layers - Ordered top -> bottom, Layer 1 = top
 * @property {number} beff           - Effective width, mm
 * @property {number} spanLength     - Span length (L), mm - used by Gamma method
 */
class CLTLayupType {
    constructor({ name = 'CLT Layup', layers = [], beff = 1000, spanLength = 5000 } = {}) {
        this.name = name;
        /** @type {CLTLayerType[]} */
        this.layers = layers;
        this.beff = beff;
        this.spanLength = spanLength;
    }

    /** @returns {CLTLayerType[]} */
    getLayers() {
        return this.layers;
    }

    getTotalThickness() {
        return this.layers.reduce((sum, l) => sum + l.thickness, 0);
    }

    /**
     * Distance of each layer's centroid from the TOP of the panel.
     * @returns {number[]}
     */
    getLayerTopDistances() {
        const distances = [];
        let runningTop = 0;
        for (const layer of this.layers) {
            distances.push(runningTop + layer.thickness / 2);
            runningTop += layer.thickness;
        }
        return distances;
    }

    /**
     * Distance of each layer's centroid from the panel's OVERALL mid-depth
     * centroid ("ai" in the reference formulas). Positive/negative sign
     * indicates position above/below mid-depth.
     * @returns {number[]}
     */
    getLayerCentroidDistances() {
        const totalThickness = this.getTotalThickness();
        const midDepth = totalThickness / 2;
        return this.getLayerTopDistances().map((d) => d - midDepth);
    }

    /**
     * A layup is symmetric top-to-bottom when, mirrored around mid-depth,
     * each layer matches its mirrored counterpart in thickness, angle and grade.
     * @returns {boolean}
     */
    isSymmetric() {
        const n = this.layers.length;
        for (let i = 0; i < Math.floor(n / 2); i++) {
            const top = this.layers[i];
            const bottom = this.layers[n - 1 - i];
            if (top.thickness !== bottom.thickness) return false;
            if (top.angle !== bottom.angle) return false;
            if (top.grade.name !== bottom.grade.name) return false;
        }
        return true;
    }

    /**
     * Validate this layup against the constraints of a given analytical method.
     * @param {'shear-analogy'|'gamma'} method
     * @returns {{ isValid: boolean, warnings: string[] }}
     */
    validateForMethod(method) {
        const warnings = [];
        const n = this.layers.length;

        if (n === 0) {
            warnings.push('Layup has no layers.');
            return { isValid: false, warnings };
        }

        if (method === 'shear-analogy') {
            if (n < 3 || n > 9) {
                warnings.push('Shear Analogy method requires between 3 and 9 layers.');
            }
            if (!this.isSymmetric()) {
                warnings.push('Shear Analogy method requires a layup symmetric top-to-bottom.');
            }
        } else if (method === 'gamma') {
            if (n !== 3 && n !== 5) {
                warnings.push('Gamma method only supports exactly 3 or 5 layers.');
            }
        } else {
            warnings.push(`Unknown analytical method: ${method}`);
        }

        return { isValid: warnings.length === 0, warnings };
    }
}
