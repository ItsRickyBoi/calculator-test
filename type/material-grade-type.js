/**
 * MaterialGrade
 * Represents a timber grade's mechanical properties used in CLT calculations.
 *
 * @property {string} name - Grade name, e.g. "MGP10"
 * @property {number} E    - Modulus of Elasticity along grain (0 deg), MPa
 * @property {number} E90  - Modulus of Elasticity across grain (90 deg), MPa
 * @property {number} G    - Shear Modulus, MPa
 * @property {number} G90  - Rolling shear modulus (90 deg / cross layer), MPa
 */
class MaterialGrade {
    constructor(name, E, E90, G, G90) {
        this.name = name;
        this.E = E;
        this.E90 = E90;
        this.G = G;
        this.G90 = G90;
    }
}

/**
 * Static registry of known material grades, extracted from
 * floor-panel-properties.xlsx (P8:T9).
 */
class MaterialGradeRegistry {
    static grades = {
        MGP10: new MaterialGrade('MGP10', 1100, 110, 687.5, 62.5),
        MGP12: new MaterialGrade('MGP12', 1100, 110, 687.5, 62.5),
    };

    /**
     * @param {string} name
     * @returns {MaterialGrade}
     */
    static get(name) {
        const grade = MaterialGradeRegistry.grades[name];
        if (!grade) {
            throw new Error(`Unknown material grade: ${name}`);
        }
        return grade;
    }

    /**
     * @returns {string[]}
     */
    static list() {
        return Object.keys(MaterialGradeRegistry.grades);
    }
}
