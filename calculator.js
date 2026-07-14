(function () {
    const els = {
        grade: document.getElementById('input-grade'),
        totalLayers: document.getElementById('input-total-layers'),
        beff: document.getElementById('input-beff'),
        length: document.getElementById('input-length'),
        layersContainer: document.getElementById('layers-container'),
        methodHint: document.getElementById('method-hint'),
        form: document.getElementById('layup-form'),
        formWarnings: document.getElementById('form-warnings'),

        outputEmpty: document.getElementById('output-empty'),
        outputInvalid: document.getElementById('output-invalid'),
        outputShear: document.getElementById('output-shear'),
        outputGamma: document.getElementById('output-gamma'),

        shearEIeff: document.getElementById('shear-eieff'),
        shearThickness: document.getElementById('shear-thickness'),
        shearTableBody: document.querySelector('#shear-table tbody'),

        gammaEIeff: document.getElementById('gamma-eieff'),
        gammaThickness: document.getElementById('gamma-thickness'),
        gammaTableBody: document.querySelector('#gamma-table tbody'),
    };

    function initGradeOptions() {
        els.grade.innerHTML = MaterialGradeRegistry.list()
            .map((name) => `<option value="${name}">${name}</option>`)
            .join('');
    }

    function getSelectedMethod() {
        return document.querySelector('input[name="method"]:checked').value;
    }

    function angleForIndex(index) {
        return (index - 1) % 2 === 0 ? 0 : 90;
    }

    function renderLayerInputs() {
        const totalLayers = parseInt(els.totalLayers.value, 10);
        const existingValues = Array.from(els.layersContainer.querySelectorAll('input[data-thickness]'))
            .map((input) => input.value);

        els.layersContainer.innerHTML = '';
        for (let i = 1; i <= totalLayers; i++) {
            const angle = angleForIndex(i);
            const previousValue = existingValues[i - 1] || 35;

            const row = document.createElement('div');
            row.className = 'layer-row';
            row.innerHTML = `
                <span class="layer-label">L${i}</span>
                <input type="number" class="form-control form-control-sm" data-thickness data-layer-index="${i}"
                       value="${previousValue}" min="1" step="1" aria-label="Thickness of layer ${i}">
                <span class="layer-angle">${angle}°</span>
            `;
            els.layersContainer.appendChild(row);
        }
    }

    function buildLayupFromForm() {
        const grade = MaterialGradeRegistry.get(els.grade.value);
        const beff = parseFloat(els.beff.value);
        const spanLength = parseFloat(els.length.value) * 1000;

        const thicknessInputs = Array.from(
            els.layersContainer.querySelectorAll('input[data-thickness]')
        );

        const layers = thicknessInputs.map((input) => {
            const index = parseInt(input.dataset.layerIndex, 10);
            const thickness = parseFloat(input.value);
            const angle = angleForIndex(index);
            return new CLTLayerType(index, thickness, angle, grade);
        });

        return new CLTLayupType({ name: 'CLT Layup', layers, beff, spanLength });
    }

    function fmt(value, decimals = 2) {
        if (value === null || value === undefined || Number.isNaN(value)) return '-';
        return Number(value).toLocaleString('en-US', {
            minimumFractionDigits: 0,
            maximumFractionDigits: decimals,
        });
    }

    function hideAllOutputs() {
        els.outputEmpty.classList.add('d-none');
        els.outputInvalid.classList.add('d-none');
        els.outputShear.classList.add('d-none');
        els.outputGamma.classList.add('d-none');
    }

    function renderInvalid(warnings) {
        hideAllOutputs();
        els.outputInvalid.innerHTML = `<strong>This layup is not valid for the selected method:</strong><ul class="mb-0 mt-2">${warnings
            .map((w) => `<li>${w}</li>`)
            .join('')}</ul>`;
        els.outputInvalid.classList.remove('d-none');
    }

    /**
     * @param {PanelPropertiesType} panelProperties
     * @param {CLTLayupType} cltLayup
     */
    function renderShearAnalogy(panelProperties, cltLayup) {
        hideAllOutputs();
        els.shearEIeff.textContent = fmt(panelProperties.EIeff, 2);
        els.shearThickness.textContent = fmt(panelProperties.totalThickness, 1);

        const layersByIndex = new Map(cltLayup.getLayers().map((l) => [l.index, l]));

        els.shearTableBody.innerHTML = panelProperties.layerProperties
            .map((lp) => {
                const layer = layersByIndex.get(lp.layer);
                return `
                <tr>
                    <td>Layer ${lp.layer}</td>
                    <td>${lp.role === 'cross' ? '<span class="role-cross">90°</span>' : '0°'}</td>
                    <td>${fmt(layer.thickness, 1)}</td>
                    <td>${fmt(lp.ai, 2)}</td>
                    <td>${fmt(lp.Ei, 0)}</td>
                    <td>${fmt(lp.I_own, 1)}</td>
                    <td>${fmt(lp.I_parallel, 1)}</td>
                    <td>${fmt(lp.EIi, 1)}</td>
                </tr>
            `;
            })
            .join('');

        els.outputShear.classList.remove('d-none');
    }

    function renderGamma(panelProperties) {
        hideAllOutputs();
        els.gammaEIeff.textContent = fmt(panelProperties.EIeff, 2);
        els.gammaThickness.textContent = fmt(panelProperties.totalThickness, 1);

        els.gammaTableBody.innerHTML = panelProperties.layerProperties
            .map((lp) => {
                const isCross = lp.role === 'cross';
                return `
                <tr>
                    <td>Layer ${lp.layer}</td>
                    <td>${isCross ? '<span class="role-cross">cross</span>' : 'parallel'}</td>
                    <td>${isCross ? '90°' : '0°'}</td>
                    <td>${isCross ? '-' : fmt(lp.gammaI, 4)}</td>
                    <td>${isCross ? '-' : fmt(lp.ai, 2)}</td>
                    <td>${isCross ? '-' : fmt(lp.Ei, 0)}</td>
                    <td>${isCross ? '-' : fmt(lp.EIi, 1)}</td>
                </tr>
            `;
            })
            .join('');

        els.outputGamma.classList.remove('d-none');
    }

    function runCalculation() {
        const method = getSelectedMethod();
        const cltLayup = buildLayupFromForm();

        const panelProperties = PanelPropertiesFactory.create(method).calculate(cltLayup);

        if (!panelProperties.isValid) {
            renderInvalid(panelProperties.warnings);
            return;
        }

        if (method === 'shear-analogy') {
            renderShearAnalogy(panelProperties, cltLayup);
        } else {
            renderGamma(panelProperties);
        }
    }

    function syncTotalLayersOptionsForMethod() {
        const method = getSelectedMethod();

        const options = Array.from(els.totalLayers.options);
        options.forEach((opt) => {
            const n = parseInt(opt.value, 10);
            const allowed = method === 'shear-analogy' ? n >= 3 && n <= 9 : n === 3 || n === 5;
            opt.disabled = !allowed;
        });

        const current = parseInt(els.totalLayers.value, 10);
        const currentAllowed = method === 'shear-analogy' ? current >= 3 && current <= 9 : current === 3 || current === 5;
        if (!currentAllowed) {
            els.totalLayers.value = '5';
            renderLayerInputs();
        }
    }

    function init() {
        initGradeOptions();
        renderLayerInputs();
        syncTotalLayersOptionsForMethod();

        els.totalLayers.addEventListener('change', renderLayerInputs);
        document.querySelectorAll('input[name="method"]').forEach((radio) => {
            radio.addEventListener('change', syncTotalLayersOptionsForMethod);
        });

        els.form.addEventListener('submit', (e) => {
            e.preventDefault();
            runCalculation();
        });
    }

    document.addEventListener('DOMContentLoaded', init);
})();
