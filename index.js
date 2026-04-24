const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());


function isValidEdge(edge) {
    if (typeof edge !== "string") return false;
    edge = edge.trim();

    if (!/^[A-Z]->[A-Z]$/.test(edge)) return false;

    const [parent, child] = edge.split("->");
    if (parent === child) return false;

    return true;
}

function detectCycle(node, graph, visited, recStack) {
    if (!visited.has(node)) {
        visited.add(node);
        recStack.add(node);

        for (let neighbor of (graph[node] || [])) {
            if (!visited.has(neighbor) && detectCycle(neighbor, graph, visited, recStack)) {
                return true;
            } else if (recStack.has(neighbor)) {
                return true;
            }
        }
    }
    recStack.delete(node);
    return false;
}

function buildTree(node, graph) {
    let obj = {};
    obj[node] = {};

    for (let child of (graph[node] || [])) {
        Object.assign(obj[node], buildTree(child, graph));
    }

    return obj;
}

function getDepth(node, graph) {
    if (!graph[node]) return 1;

    let max = 0;

    for (let child of graph[node]) {
        max = Math.max(max, getDepth(child, graph));
    }

    return max + 1;
}


app.post("/bfhl", (req, res) => {
    const data = req.body.data || [];

    let validEdges = [];
    let invalidEntries = [];
    let duplicateEdges = [];
    let seen = new Set();

    for (let edge of data) {
        if (!isValidEdge(edge)) {
            invalidEntries.push(edge);
            continue;
        }

        edge = edge.trim();

        if (seen.has(edge)) {
            if (!duplicateEdges.includes(edge)) {
                duplicateEdges.push(edge);
            }
            continue;
        }

        seen.add(edge);
        validEdges.push(edge);
    }


    let graph = {};
    let childSet = new Set();

    for (let edge of validEdges) {
        const [parent, child] = edge.split("->");

        if (!graph[parent]) graph[parent] = [];
        graph[parent].push(child);

        childSet.add(child);
    }

    let roots = [];
    for (let node in graph) {
        if (!childSet.has(node)) {
            roots.push(node);
        }
    }

    if (roots.length === 0 && validEdges.length > 0) {
        let allNodes = new Set();
        validEdges.forEach(e => {
            const [p, c] = e.split("->");
            allNodes.add(p);
            allNodes.add(c);
        });
        roots.push([...allNodes].sort()[0]); 
    }

    let hierarchies = [];
    let totalTrees = 0;
    let totalCycles = 0;
    let maxDepth = 0;
    let largestRoot = "";

    for (let root of roots) {
        let visited = new Set();
        let recStack = new Set();

        if (detectCycle(root, graph, visited, recStack)) {
            totalCycles++;

            hierarchies.push({
                root,
                tree: {},
                has_cycle: true
            });
        } else {
            let depth = getDepth(root, graph);

            if (
                depth > maxDepth ||
                (depth === maxDepth && (largestRoot === "" || root < largestRoot))
            ) {
                maxDepth = depth;
                largestRoot = root;
            }

            totalTrees++;

            hierarchies.push({
                root,
                tree: buildTree(root, graph),
                depth
            });
        }
    }

    res.json({
        user_id: "aarushiagarwal_04122005", 
        email_id: "aa5567@srmist.edu.in",
        college_roll_number: "RA2311003010046",
        hierarchies,
        invalid_entries: invalidEntries,
        duplicate_edges: duplicateEdges,
        summary: {
            total_trees: totalTrees,
            total_cycles: totalCycles,
            largest_tree_root: largestRoot
        }
    });
});
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));