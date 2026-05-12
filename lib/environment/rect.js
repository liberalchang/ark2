class Rect {
    constructor (id, width, height, x, y, z = 0, w = 0) {
        this.id = id;
        this.width = width;
        this.height = height;
        this.set_location(x, y, z, w);
        log.info('Rect.constructor(): 添加矩形障碍物', this.id);
    }

    set_location (x, y, z, w) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.z = z;
        this.area = this.get_area();
        log.info('Rect.constructor(): 设置位置', JSON.stringify({ x, y, z, w }));
    }

    get_area () {
        const { x, y, z, w, width, height } = this;
        const alpha = Math.atan2(2 * z * w, w * w - z * z) - Math.PI / 2;

        const xt = x + (width / 2) * Math.sin(alpha);
        const yt = y + (width / 2) * Math.cos(alpha);
        const xb = x - (width / 2) * Math.sin(alpha);
        const yb = y - (width / 2) * Math.cos(alpha);

        return [
            { x: xt + (height / 2) * Math.sin(alpha + Math.PI / 2), y: yt + (height / 2) * Math.cos(alpha + Math.PI / 2) },
            { x: xt + (height / 2) * Math.sin(alpha - Math.PI / 2), y: yt + (height / 2) * Math.cos(alpha - Math.PI / 2) },
            { x: xb + (height / 2) * Math.sin(alpha + Math.PI / 2), y: yb + (height / 2) * Math.cos(alpha + Math.PI / 2) },
            { x: xb + (height / 2) * Math.sin(alpha - Math.PI / 2), y: yb + (height / 2) * Math.cos(alpha - Math.PI / 2) }
        ];
    }

    remove (timeout = 0) {
        log.info('Rect.remove(): 删除矩形障碍物', this.id);
        setTimeout(() => environment.remove('rect:' + this.id), timeout);
    }
}

module.exports = Rect;
