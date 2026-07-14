class PanelProperties {
    /**
     * @param {CLTLayupType} cltLayup
     * @returns {PanelPropertiesType}
     */
    calculate(cltLayup) {
        throw new Error('calculate() must be implemented by a subclass');
    }

    /** Shared helper: builds a failed/invalid result from validation warnings. */
    _invalidResult(method, cltLayup, warnings) {
        return new PanelPropertiesType({
            method,
            layerProperties: [],
            EIeff: 0,
            totalThickness: cltLayup.getTotalThickness(),
            isValid: false,
            warnings,
        });
    }
}

class ShearAnalogyMethod extends PanelProperties {
    calculate(cltLayup) {
        const { isValid, warnings } = cltLayup.validateForMethod('shear-analogy');
        if (!isValid) {
            return this._invalidResult('shear-analogy', cltLayup, warnings);
        }

        const layers = cltLayup.getLayers();
        const beff = cltLayup.beff;
        const n = layers.length;

        const hi = new Array(n);
        for (let i = 0; i < n; i++) {
            let sumFromI = 0;
            for (let j = i; j < n; j++) sumFromI += layers[j].thickness;
            hi[i] = sumFromI + layers[i].thickness / 2;
        }

        const layerProperties = [];
        let EIeff = 0;

        for (let i = 0; i < n; i++) {
            const layer = layers[i];
            const ti = layer.thickness;
            const Ei = layer.isParallel() ? layer.grade.E : 0;
            const Gi = layer.getG();

            const I_own = (beff * Math.pow(ti, 3)) / 12;
            const I_parallel = beff * ti * Math.pow(hi[i], 2);
            const EIi = (I_own + I_parallel) * Ei;

            EIeff += EIi;

            layerProperties.push(new CLTLayerPropertiesType({
                layer: layer.index,
                ai: hi[i],
                Ei,
                Gi,
                I_own,
                I_parallel,
                EIi,
                role: layer.isParallel() ? 'parallel' : 'cross',
            }));
        }

        return new PanelPropertiesType({
            method: 'shear-analogy',
            layerProperties,
            EIeff,
            totalThickness: cltLayup.getTotalThickness(),
            isValid: true,
            warnings: [],
        });
    }
}

class GammaMethod extends PanelProperties {
    calculate(cltLayup) {
        const { isValid, warnings } = cltLayup.validateForMethod('gamma');
        if (!isValid) {
            return this._invalidResult('gamma', cltLayup, warnings);
        }

        const layers = cltLayup.getLayers();
        const beff = cltLayup.beff;
        const L = cltLayup.spanLength;

        const parallelIdx = [];
        const crossIdx = [];
        layers.forEach((l, idx) => (l.isParallel() ? parallelIdx : crossIdx).push(idx));

        const alternationWarnings = this._validateAlternation(layers, parallelIdx);
        if (alternationWarnings.length > 0) {
            return this._invalidResult('gamma', cltLayup, alternationWarnings);
        }

        const k = parallelIdx.length;
        const middlePos = k === 3 ? 1 : -1;

        const gamma = new Array(k).fill(1);
        for (let m = 0; m < k; m++) {
            if (m === middlePos) {
                gamma[m] = 1;
                continue;
            }
            const layerIdx = parallelIdx[m];
            const layer = layers[layerIdx];
            const crossLayer = layerIdx + 1 < layers.length && layers[layerIdx + 1].isCross()
                ? layers[layerIdx + 1]
                : layers[layerIdx - 1];

            const Ei = layer.grade.E;
            const ti = layer.thickness;
            const tCross = crossLayer.thickness;
            const G90Cross = crossLayer.grade.G90;

            gamma[m] = 1 / (1 + (Math.PI ** 2 * Ei * ti * tCross) / (beff * G90Cross * Math.pow(L, 2)));
        }

        const z = new Array(k).fill(0);
        for (let m = 1; m < k; m++) {
            const aLayerIdx = parallelIdx[m - 1];
            const bLayerIdx = parallelIdx[m];
            let between = 0;
            for (let idx = aLayerIdx + 1; idx < bLayerIdx; idx++) between += layers[idx].thickness;
            z[m] = z[m - 1] + layers[aLayerIdx].thickness / 2 + between + layers[bLayerIdx].thickness / 2;
        }

        const Ai = parallelIdx.map((idx) => beff * layers[idx].thickness);
        const Ei = parallelIdx.map((idx) => layers[idx].grade.E);

        let num = 0;
        let den = 0;
        for (let m = 0; m < k; m++) {
            num += gamma[m] * Ei[m] * Ai[m] * z[m];
            den += gamma[m] * Ei[m] * Ai[m];
        }
        const zNa = den !== 0 ? num / den : 0;
        const ai = z.map((zi) => zi - zNa);

        const layerProperties = [];
        let EIeff = 0;

        for (let idx = 0; idx < layers.length; idx++) {
            const layer = layers[idx];
            if (layer.isCross()) {
                layerProperties.push(new CLTLayerPropertiesType({
                    layer: layer.index,
                    ai: null,
                    Ei: 0,
                    Gi: layer.getG(),
                    I_own: 0,
                    I_parallel: 0,
                    EIi: 0,
                    gammaI: null,
                    role: 'cross',
                }));
                continue;
            }

            const m = parallelIdx.indexOf(idx);
            const ti = layer.thickness;
            const I_own = (beff * Math.pow(ti, 3)) / 12;
            const I_parallel = gamma[m] * beff * ti * Math.pow(ai[m], 2);
            const EIi = (I_own + I_parallel) * Ei[m];
            EIeff += EIi;

            layerProperties.push(new CLTLayerPropertiesType({
                layer: layer.index,
                ai: ai[m],
                Ei: Ei[m],
                Gi: layer.getG(),
                I_own,
                I_parallel,
                EIi,
                gammaI: gamma[m],
                role: 'parallel',
            }));
        }

        return new PanelPropertiesType({
            method: 'gamma',
            layerProperties,
            EIeff,
            totalThickness: cltLayup.getTotalThickness(),
            isValid: true,
            warnings: [],
        });
    }

    _validateAlternation(layers, parallelIdx) {
        const warnings = [];
        if (parallelIdx.length < 2) {
            warnings.push('Gamma method requires at least 2 parallel (0 deg) layers.');
            return warnings;
        }
        for (let m = 0; m < parallelIdx.length - 1; m++) {
            const a = parallelIdx[m];
            const b = parallelIdx[m + 1];
            if (b - a !== 2) {
                warnings.push('Gamma method requires exactly one cross layer between each pair of parallel layers.');
                return warnings;
            }
        }
        if (!layers[0].isParallel() || !layers[layers.length - 1].isParallel()) {
            warnings.push('Gamma method requires the first and last layer to be parallel (0 deg).');
        }
        return warnings;
    }
}

class PanelPropertiesFactory {
    /**
     * @param {'shear-analogy'|'gamma'} methodName
     * @returns {PanelProperties}
     */
    static create(methodName) {
        switch (methodName) {
            case 'shear-analogy':
                return new ShearAnalogyMethod();
            case 'gamma':
                return new GammaMethod();
            default:
                throw new Error(`Unknown analytical method: ${methodName}`);
        }
    }
}
