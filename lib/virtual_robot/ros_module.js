class RosModule {
    close () {
        this.robot = null;

        // 取消定时器
        for (const name of Object.keys(this)) {
            if (name.startsWith('__st')) {
                clearTimeout(this[name]);
                this[name] = null;
            }
        }
    }
}

module.exports = RosModule;
