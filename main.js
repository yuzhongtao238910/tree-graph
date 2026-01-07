import { mockTree } from "./mockTree.js";
import { getFlatTreeData, getTreeDataWithLevelAndParent, generateNodeLine } from "./utils.js";


class TreeGraph {
    constructor(container = "", options = {}, styles = {}, treeData = {}, config = {}) {
        this.container = container;
        this.options = options;
        this.styles = styles;
        this.treeData = treeData;
        this.config = config;
        this.init();
    }

    init() {
        this.canvas = document.createElement("canvas");
        this.canvas.width = this.options.width;
        this.canvas.height = this.options.height;
        this.canvasContext = this.canvas.getContext("2d");

        this.canvas.style.width = this.options.width + 'px';
        this.canvas.style.height = this.options.height + 'px';
        this.canvas.style.background = '#eee';

        this.initPosition = {
            x: 0,
            y: 0
        }


        this.scale = 1;
        this.scaleStep = 0.05;




        this.t = 0; // 0 ~ 1 的参数
        this.speed = 0.005; // 控制动画快慢

        for (const key in this.styles) {
            this.canvas.style[key] = this.styles[key];
        }
        this.container.appendChild(this.canvas);
        this.handleTreeData();
    }

    handleTreeData() {
        this.flatTreeData = getFlatTreeData(this.treeData);


        this.treeDataWithLevelAndParentData = getTreeDataWithLevelAndParent(this.flatTreeData);

        this.nodeLines = generateNodeLine(this.treeDataWithLevelAndParentData, []);

        this.getItemPosition(this.treeDataWithLevelAndParentData);


        this.fitToCanvas();


        this.render();


        this.addTranform();

    }


    fitToCanvas() {
        // 第一步，就算node里面的最大的x和最大的y，最小的x，和最小的y
        const {
            minX,
            minY,
            maxX,
            maxY,
            width,
            height
        } = this.getTreeBounds();



        const canvasWidth = this.canvas.width;

        const canvasHeight = this.canvas.height;




        const padding = 100; // 给点边距

        const availableWidth = canvasWidth - padding * 2;
        const availableHeight = canvasHeight - padding * 2;

        const scaleX = availableWidth / width;
        const scaleY = availableHeight / height;


        this.scale = Math.min(scaleX, scaleY);





        const canvasCenterX = this.canvas.width / 2;
        const canvasCenterY = this.canvas.height / 2;


        const treeCenterX = minX + width / 2;
        const treeCenterY = minY + height / 2;


        this.initPosition.x = canvasCenterX - treeCenterX * this.scale;
        this.initPosition.y = canvasCenterY - treeCenterY * this.scale;

        
        this.canvasContext.setTransform(this.scale, 0, 0, this.scale, this.initPosition.x, this.initPosition.y);


    }




    getTreeBounds() {
        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;
    
        this.flatTreeData.forEach(item => {
            const x = item.x_position;
            const y = item.y_position;
    
            minX = Math.min(minX, x);
            minY = Math.min(minY, y);
            maxX = Math.max(maxX, x);
            maxY = Math.max(maxY, y);
        });
    
        return {
            minX,
            minY,
            maxX,
            maxY,
            width: maxX - minX,
            height: maxY - minY
        };
    }




    getItemPosition(item) {
        let initTtemPosition = {
            x: 0,
            y: 0
        }

        let x_graph_width = 50;
        let y_graph_width = 50;

        if (item.children.length) {
            item.x_position = 0;
            item.y_position = 0;
            item.children.forEach((child, index) => {
                this.getItemChildPosition(child, x_graph_width, y_graph_width, index);
            });
        }


        if (this.config.isHierarchy) {

            // 计算层级，倒序排列哈

            const maxLevel = Math.max(...this.flatTreeData.map(item => item.level));
            const minLevel = Math.min(...this.flatTreeData.map(item => item.level));

            const levelMap = new Map();

            this.flatTreeData.forEach(item => {
                levelMap.set(item.level, [...levelMap.get(item.level) || [], item]);
            });


            for (let i = maxLevel - 1; i >= minLevel; i--) { 
                const items = levelMap.get(i);
                items.forEach(item => {
                    const allChildren = this.flatTreeData.filter(it => it.parentId === item.id);
                    if (allChildren.length) {
                        item.x_position = (allChildren.reduce((acc, curr) => acc + curr.x_position, 0)) / allChildren.length;
                    } else {
                        item.x_position = item.x_position;
                    }
                });
            }




            

        } 
    }


    getItemChildPosition(item, x_graph_width, y_graph_width, index) {

        const { level, parentId } = item;

        const parentItem = this.flatTreeData.find(item => item.id === parentId);



        if (index === 0) {
            // 需要取父级的x_position
            item.x_position = parentItem.x_position;
            item.y_position = (level - 1) * y_graph_width;
        } else if (index > 0) {

            const currentIndex = this.flatTreeData.findIndex(it => it.id === item.id);
            const beforeItem = this.flatTreeData.find((item, idx) => idx === currentIndex - 1);

            item.x_position = Math.max(parentItem.x_position + (index) * x_graph_width, beforeItem.x_position + x_graph_width);
            item.y_position = (level - 1) * y_graph_width;
        }

        if (item.children.length) {
            item.children.forEach((child, index) => {
                this.getItemChildPosition(child, x_graph_width, y_graph_width, index);
            });
        }
    }


    // 默认的横向的宽度是50，属相宽度是50

    render() {


        // 1️⃣ 重置 transform
        // this.canvasContext.setTransform(1, 0, 0, 1, 0, 0);
        // // 1️⃣ 清空画布
        // this.canvasContext.clearRect(0, 0, this.canvas.width, this.canvas.height);


        // // 2️⃣ 变换坐标系
        // this.canvasContext.setTransform(this.scale, 0, 0, this.scale, this.initPosition.x, this.initPosition.y);




        this.nodeLines.forEach(item => {
            this.renderNodeLine(item);
        });




        // 获取位置
        this.flatTreeData.forEach(item => {
            this.renderItem(item);
        });
    }


    renderNodeLine(item) {
        const { start, end } = item;
        this.canvasContext.beginPath();

        if (start.x_position === end.x_position) {
            this.canvasContext.moveTo(start.x_position, start.y_position);
            this.canvasContext.lineTo(end.x_position, end.y_position);
            this.canvasContext.closePath();

            // this.addOneBall(start, end);



        } else {
            this.canvasContext.moveTo(start.x_position, start.y_position);
            this.canvasContext.lineTo(start.x_position, (start.y_position + end.y_position) / 2);

            this.canvasContext.lineTo(end.x_position, (start.y_position + end.y_position) / 2);
            this.canvasContext.lineTo(end.x_position, end.y_position);
        }

        this.canvasContext.strokeStyle = 'black';
        this.canvasContext.stroke();
    }


    addOneBall(start, end) {

        const { x_position: startX, y_position: startY } = start;
        const { x_position: endX, y_position: endY } = end;



        const x = startX + (endX - startX) * this.t;
        const y = startY + (endY - startY) * this.t;


        // this.canvasContext.beginPath();
        this.canvasContext.arc(x, y, 4, 0, 2 * Math.PI);

        this.canvasContext.fillStyle = 'blue';


        // 设置填充颜色

        // 填充圆
        this.canvasContext.fill();

        // （可选）画边框
        this.canvasContext.strokeStyle = 'black';
        this.canvasContext.stroke();
        // this.canvasContext.fill();
        // this.canvasContext.closePath();


        this.t += this.speed;
        if (this.t > 1) {
            this.t = 0; // 到达终点重新开始
        }



    }


    renderItem(item) {
        const { x_position, y_position } = item;
        // 开始一条新路径
        this.canvasContext.beginPath();

        // 画圆：圆心 (100,100)，半径 10，起始角 0，结束角 2π
        this.canvasContext.arc(x_position, y_position, 10, 0, 2 * Math.PI);

        // 设置填充颜色
        this.canvasContext.fillStyle = 'red';

        // 填充圆
        this.canvasContext.fill();

        // （可选）画边框
        this.canvasContext.strokeStyle = 'black';
        this.canvasContext.stroke();
    }



    addTranform() {

        let isDown = false;

        let initPosition = {
            x: 0,
            y: 0
        }


        this.canvas.onmousedown = (e) => {
            isDown = true;
            initPosition = {
                x: e.offsetX,
                y: e.offsetY
            }
        };
        this.canvas.onmouseup = (e) => {

            isDown = false;

            this.initPosition = {
                x: e.offsetX - initPosition.x + this.initPosition.x,
                y: e.offsetY - initPosition.y + this.initPosition.y
            }

            // this.canvas.onmousedown = null;
            // this.canvas.onmousemove = null;
        };
        this.canvas.onmousemove = (e) => {
            if (isDown) {


                this.canvas.style.cursor = 'grabbing'

                // this.initPosition.x = e.offsetX - initPosition.x + this.initPosition.x;
                // this.initPosition.y = e.offsetY - initPosition.y + this.initPosition.y;
                // // 1️⃣ 重置 transform
                this.canvasContext.setTransform(1, 0, 0, 1, 0, 0);
                // 1️⃣ 清空画布
                this.canvasContext.clearRect(0, 0, this.canvas.width, this.canvas.height);

                // 2️⃣ 变换坐标系
                this.canvasContext.setTransform(this.scale, 0, 0, this.scale, e.offsetX - initPosition.x + this.initPosition.x, e.offsetY - initPosition.y + this.initPosition.y);

                // 3️⃣ 重新绘制所有内容
                this.render();
            } else {
                this.canvas.style.cursor = 'default'
            }
        };





        this.canvas.addEventListener("wheel", (e) => {
            e.preventDefault();
            const { offsetX, offsetY } = e;


            // 根据当前的屏幕坐标来计算这个世界坐标

            // 屏幕坐标 & scale + 偏移量 = 世界坐标

            // 屏幕X = 世界X * scale + offsetX


            const worldX = (this.initPosition.x - offsetX) / this.scale
            const worldY = (this.initPosition.y - offsetY) / this.scale




            if (e.deltaY > 0) {
                this.scale += this.scaleStep;
            } else {
                this.scale -= this.scaleStep;
            }


            this.initPosition.x = offsetX + worldX * this.scale;
            this.initPosition.y = offsetY + worldY * this.scale;

            // // 1️⃣ 重置 transform
            this.canvasContext.setTransform(1, 0, 0, 1, 0, 0);
            // 1️⃣ 清空画布
            this.canvasContext.clearRect(0, 0, this.canvas.width, this.canvas.height);


            // 2️⃣ 变换坐标系
            this.canvasContext.setTransform(this.scale, 0, 0, this.scale, this.initPosition.x, this.initPosition.y);

            // 3️⃣ 重新绘制所有内容
            this.render();

        }, {
            passive: false
        })
    }
}


new TreeGraph(document.getElementById("canvas1"), { width: 800, height: 600 }, { background: "#fff", border: "1px solid #000" }, mockTree, {
    isHierarchy: true
});


new TreeGraph(document.getElementById("canvas2"), { width: 800, height: 600 }, { background: "#fff", border: "1px solid #000" }, mockTree, {
    isHierarchy: false
});