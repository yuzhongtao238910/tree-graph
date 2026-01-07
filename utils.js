// 将树形数据扁平化 这块需要进行深拷贝的哈
export function getFlatTreeData( treeData = {} ) {
    let flatTreeData = [];
    const traverse = ( node = {}, parentId = -1, level = 1 ) => {
        flatTreeData.push( node );
        node.parentId = parentId;
        node.level = level;
        if ( node.children ) {
            node.children.forEach( child => traverse( child, node.id, level + 1 ) );
        }
    };
    traverse( treeData );

    flatTreeData = flatTreeData.map( item => {
        return {
            ...item,
            children: []
        }
    });

    return flatTreeData;
}

// 数据需要有层级的概念，以及父级的概念

export function getTreeDataWithLevelAndParent( flatTreeData = [], parent = -1 ) {
    // 这块是需要将平级数据转换为树形数据哈

    const map = new Map();

    let root = null;

    const newFlatTreeData = flatTreeData.map(item => {
        item.children = [];
        return item;
    });

    newFlatTreeData.forEach( item => {
        map.set( item.id, item );
        if (item.parentId === -1) {
            root = item;
        }
    });

    newFlatTreeData.forEach( item => {
        if (map.get(item.parentId)) {
            map.get(item.parentId).children = map.get(item.parentId).children || [];
            map.get(item.parentId).children.push( item );
        }
    });
    

    return root;
}




export function generateNodeLine(treeData = {}, nodeLine = []) {
    if (treeData.children.length) {
        treeData.children.forEach(child => {
            nodeLine.push({
                start: treeData,
                end: child
            });
            generateNodeLine(child, nodeLine);
        });
    }
    return nodeLine;
}