/**
 * @property {number} index      - 1-based layer index, counted from the top (Layer 1 = top)
 * @property {number} thickness  - Layer thickness (ti), mm
 * @property {number} angle      - Grain angle relative to panel span: 0 or 90 (degrees)
 * @property {MaterialGrade} grade - Material grade assigned to this layer
 */
class CLTLayerType {
    constructor(index, thickness, angle, grade) {
        if (angle !== 0 && angle !== 90) {
            throw new Error(`Layer ${index}: angle must be 0 or 90, got ${angle}`);
        }
        this.index = index;
        this.thickness = thickness;
        this.angle = angle;
        this.grade = grade;
    }

    isParallel() {
        return this.angle === 0;
    }

    isCross() {
        return this.angle === 90;
    }

    getE() {
        return this.isParallel() ? this.grade.E : this.grade.E90;
    }

    getG() {
        return this.isParallel() ? this.grade.G : this.grade.G90;
    }
}
