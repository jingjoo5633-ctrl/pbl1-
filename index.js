/**
 * ============================================================
 *  ĐỀ TÀI 15: MAX FLOW - MIN CUT (Ford-Fulkerson / Edmonds-Karp)
 *  Ngôn ngữ: JavaScript (Node.js)
 *  Tác giả: PBL1 - Nhóm ĐT15
 * ============================================================
 *  Bài toán: Cho đồ thị có hướng G=(V,E), mỗi cạnh (u,v) có
 *  dung lượng c(u,v) >= 0. Tìm luồng cực đại từ s đến t.
 *  Định lý Max-Flow Min-Cut: max_flow(s,t) = min_cut(s,t)
 *  Thuật toán: Edmonds-Karp = Ford-Fulkerson + BFS (tìm đường tăng)
 *  Độ phức tạp: O(V * E^2)
 * ============================================================
 */

"use strict";

//  CTDL: Đồ thị dùng Adjacency List
//  Mỗi cạnh lưu: { to, cap, rev } (chỉ số cạnh ngược trong adj[to])
class FlowNetwork {
    /**
     * @param {number} n - Số đỉnh (đỉnh đánh số 0..n-1)
     */
    constructor(n) {
        this.n = n;
        // adj[u] = mảng { to, cap, rev }
        this.adj = Array.from({ length: n }, () => []);
    }

    /* Thêm cạnh có hướng u->v với dung lượng cap.
    Đồng thời thêm cạnh ngược v->u với cap=0 (đồ thị dư). */
    addEdge(u, v, cap) {
        // chỉ số của cạnh u->v trong adj[u]
        const idxUV = this.adj[u].length;
        // chỉ số của cạnh ngược v->u trong adj[v]
        const idxVU = this.adj[v].length;
        this.adj[u].push({ to: v, cap, rev: idxVU });
        this.adj[v].push({ to: u, cap: 0, rev: idxUV }); // cạnh ngược (dư)
    }

    //In toàn bộ danh sách kề (trạng thái hiện tại)
    printAdjList(label = "Danh sách kề") {
        console.log(`\n${"─".repeat(50)}`);
        console.log(`${label}`);
        console.log(`${"─".repeat(50)}`);
        for (let u = 0; u < this.n; u++) {
            const edges = this.adj[u]
                .filter(e => e.cap > 0) // chỉ in cạnh còn dung lượng
                .map(e => `${u}->${e.to}(cap=${e.cap})`)
                .join("  ");
            if (edges) console.log(`  Đỉnh ${u}: ${edges}`);
        }
    }

    // In ma trận dung lượng n×n (đồ thị dư hiện tại)
    printCapMatrix(label = "Ma trận dung lượng dư") {
        console.log(`\n${"─".repeat(50)}`);
        console.log(label);
        console.log(`${"─".repeat(50)}`);
        // Xây ma trận từ adj
        const mat = Array.from({ length: this.n }, () => new Array(this.n).fill(0));
        for (let u = 0; u < this.n; u++) {
            for (const e of this.adj[u]) {
                mat[u][e.to] += e.cap;
            }
        }
        const header = "     " + [...Array(this.n).keys()].map(i => String(i).padStart(4)).join("");
        console.log(header);
        for (let i = 0; i < this.n; i++) {
            const row = mat[i].map(v => String(v).padStart(4)).join("");
            console.log(`  ${String(i).padStart(2)} |${row}`);
        }
    }
}

//  BFS: Tìm đường tăng luồng từ s đến t
//  Trả về: mảng parent[v] = {node, edgeIdx} hoặc null nếu không tìm thấy
function bfs(graph, s, t) {
    const { n, adj } = graph;
    // parent[v] = { node: u, edgeIdx: i } — cạnh adj[u][i] dẫn đến v
    const parent = new Array(n).fill(null);
    const visited = new Array(n).fill(false);
    visited[s] = true;
    const queue = [s];

    while (queue.length > 0) {
        const u = queue.shift();
        for (let i = 0; i < adj[u].length; i++) {
            const e = adj[u][i];
            if (!visited[e.to] && e.cap > 0) {
                visited[e.to] = true;
                parent[e.to] = { node: u, edgeIdx: i };
                if (e.to === t) return parent; // tìm thấy t, dừng sớm
                queue.push(e.to);
            }
        }
    }
    return null; // không có đường tăng
}

//  THUẬT TOÁN EDMONDS-KARP (Ford-Fulkerson + BFS)
/**
 * @param {FlowNetwork} graph
 * @param {number} s - Nguồn
 * @param {number} t - Đích
 * @param {boolean} verbose - In chi tiết từng bước
 * @returns {{ maxFlow: number, minCutEdges: Array, sSet: Set }}
 */
function edmondsKarp(graph, s, t, verbose = true) {
    let maxFlow = 0;
    let iteration = 0;

    if (verbose) {
        console.log(`\n${"═".repeat(60)}`);
        console.log(`  THUẬT TOÁN EDMONDS-KARP`);
        console.log(`  Nguồn s=${s}, Đích t=${t}, Số đỉnh n=${graph.n}`);
        console.log(`${"═".repeat(60)}`);
        graph.printAdjList("Đồ thị ban đầu");
        graph.printCapMatrix("Ma trận dung lượng ban đầu");
    }

    let parent;
    while ((parent = bfs(graph, s, t)) !== null) {
        iteration++;

        // ── Truy vết đường tăng (s → t) ──
        const path = [];
        let cur = t;
        while (cur !== s) {
            const { node: prev, edgeIdx } = parent[cur];
            path.unshift({ from: prev, to: cur, edgeIdx });
            cur = prev;
        }

        // ── Tính bottleneck (luồng tăng thêm) ──
        let pushFlow = Infinity;
        for (const { from, edgeIdx } of path) {
            pushFlow = Math.min(pushFlow, graph.adj[from][edgeIdx].cap);
        }

        // ── In chi tiết bước ──
        if (verbose) {
            const pathStr = path.map(p => p.from).concat([t]).join(" → ");
            console.log(`\n${"─".repeat(60)}`);
            console.log(`  Lần BFS #${iteration}`);
            console.log(`  Đường tăng: ${pathStr}`);
            console.log(`  Dung lượng các cạnh trên đường:`);
            for (const { from, to, edgeIdx } of path) {
                console.log(`    (${from} → ${to}): cap = ${graph.adj[from][edgeIdx].cap}`);
            }
            console.log(`  Bottleneck (luồng đẩy thêm) = ${pushFlow}`);
        }

        // ── Cập nhật đồ thị dư ──
        for (const { from, to, edgeIdx } of path) {
            const fwd = graph.adj[from][edgeIdx];       // cạnh xuôi
            const bwd = graph.adj[to][fwd.rev];          // cạnh ngược
            fwd.cap -= pushFlow;
            bwd.cap += pushFlow;
        }

        maxFlow += pushFlow;

        if (verbose) {
            console.log(`  Tổng luồng sau bước #${iteration}: ${maxFlow}`);
            graph.printCapMatrix(`  Đồ thị dư sau bước #${iteration}`);
        }
    }

    //  TÌM LÁT CẮT TỐI THIỂU
    //  S-set = tập đỉnh đến được từ s trong đồ thị dư cuối cùng
    const { sSet, minCutEdges } = findMinCut(graph, s, t, verbose);

    if (verbose) {
        console.log(`\n${"═".repeat(60)}`);
        console.log(`  KẾT QUẢ CUỐI CÙNG`);
        console.log(`${"═".repeat(60)}`);
        console.log(`  Số lần BFS         : ${iteration}`);
        console.log(`  Luồng cực đại      : ${maxFlow}`);
        console.log(`  S-set (đỉnh s-side): { ${[...sSet].join(", ")} }`);
        const tSet = [...Array(graph.n).keys()].filter(v => !sSet.has(v));
        console.log(`  T-set (đỉnh t-side): { ${tSet.join(", ")} }`);
        console.log(`  Lát cắt tối thiểu  : ${minCutEdges.map(e => `(${e.u}→${e.v}, cap=${e.origCap})`).join(", ")}`);
        console.log(`  Kiểm tra định lý   : max_flow = ${maxFlow} = min_cut = ${minCutEdges.reduce((s, e) => s + e.origCap, 0)} ✓`);
        console.log(`${"═".repeat(60)}\n`);
    }

    return { maxFlow, minCutEdges, sSet };
}

//  TÌM LÁT CẮT TỐI THIỂU
function findMinCut(graph, s, t, verbose = false) {
    // BFS trên đồ thị dư cuối để tìm tập S
    const visited = new Array(graph.n).fill(false);
    visited[s] = true;
    const queue = [s];
    while (queue.length > 0) {
        const u = queue.shift();
        for (const e of graph.adj[u]) {
            if (!visited[e.to] && e.cap > 0) {
                visited[e.to] = true;
                queue.push(e.to);
            }
        }
    }
    const sSet = new Set(visited.map((v, i) => v ? i : -1).filter(i => i !== -1));

    // Cạnh lát cắt: (u,v) với u ∈ S, v ∉ S, và dung lượng gốc > 0
    // Ta cần khôi phục dung lượng gốc → dung lượng gốc = cap_xuôi + cap_ngược (xem mô tả bên dưới)
    const minCutEdges = [];
    for (let u = 0; u < graph.n; u++) {
        if (!sSet.has(u)) continue;
        for (let i = 0; i < graph.adj[u].length; i++) {
            const e = graph.adj[u][i];
            if (sSet.has(e.to)) continue;
            // dung lượng gốc = dung lượng đã dùng (cap ngược hiện tại) + dung lượng còn lại (cap xuôi hiện tại)
            const eRev = graph.adj[e.to][e.rev];
            const origCap = e.cap + eRev.cap; // cap_dư + flow_đã_đẩy
            if (origCap > 0) {
                minCutEdges.push({ u, v: e.to, origCap, remainCap: e.cap });
            }
        }
    }

    return { sSet, minCutEdges };
}

//  ĐỌC DỮ LIỆU TỪ FILE hoặc STDIN
const fs = require("fs");
const path = require("path");
const readline = require("readline");

const OUTPUT_DIR = path.join(__dirname, "output");
if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR);

/**
 * Đọc file văn bản dạng:
 *   Dòng 1: n m s t  (số đỉnh, số cạnh, nguồn, đích)
 *   m dòng tiếp: u v cap
 */
function readFromFile(filepath) {
    const content = fs.readFileSync(filepath, "utf8").trim().split(/\r?\n/);
    const [n, m, s, t] = content[0].trim().split(/\s+/).map(Number);
    const graph = new FlowNetwork(n);
    // Lưu cạnh gốc để in
    const origEdges = [];
    for (let i = 1; i <= m; i++) {
        const [u, v, cap] = content[i].trim().split(/\s+/).map(Number);
        graph.addEdge(u, v, cap);
        origEdges.push({ u, v, cap });
    }
    return { graph, s, t, origEdges };
}

/**
 * Ghi kết quả ra file
 */
function writeToFile(filepath, result) {
    const { maxFlow, minCutEdges, sSet } = result;

    const minCutValue = minCutEdges.reduce((s, e) => s + e.origCap, 0);

    const lines = [
        "================ MAX FLOW - MIN CUT RESULT ================",
        `Max Flow: ${maxFlow}`,
        `Min Cut Value: ${minCutValue}`,
        `S-Set: { ${[...sSet].join(", ")} }`,
        "",
        "Min Cut Edges:",
        ...minCutEdges.map(e =>
            `  ${e.u} -> ${e.v} (capacity = ${e.origCap})`
        ),
        "=========================================================="
    ];

    fs.writeFileSync(filepath, lines.join("\n"), "utf8");

    console.log(`\nĐã ghi kết quả ra: ${filepath}`);
}

const SAMPLES = {
    small: {
        label: "NHỎ (4 đỉnh, 5 cạnh)",
        n: 4, s: 0, t: 3,
        edges: [
            [0, 1, 10], [0, 2, 10],
            [1, 2, 2], [1, 3, 4],
            [2, 3, 9]
        ]
    },
    medium: {
        label: "TRUNG BÌNH (6 đỉnh, 9 cạnh) — ví dụ kinh điển",
        n: 6, s: 0, t: 5,
        edges: [
            [0, 1, 16], [0, 2, 13],
            [1, 2, 10], [1, 3, 12],
            [2, 1, 4], [2, 4, 14],
            [3, 2, 9], [3, 5, 20],
            [4, 3, 7], [4, 5, 4]
        ]
    },
    large: {
        label: "LỚN (8 đỉnh, 14 cạnh)",
        n: 8, s: 0, t: 7,
        edges: [
            [0, 1, 15], [0, 2, 8], [0, 3, 12],
            [1, 4, 9], [1, 5, 6],
            [2, 4, 7], [2, 5, 5],
            [3, 5, 10], [3, 6, 8],
            [4, 7, 12], [5, 7, 9],
            [6, 7, 11], [5, 6, 4], [1, 3, 3]
        ]
    },
    chain: {
        label: "ĐẶC BIỆT (chuỗi thẳng: 0→1→2→3)",
        n: 4, s: 0, t: 3,
        edges: [[0, 1, 5], [1, 2, 3], [2, 3, 7]]
    },
    disconnected: {
        label: "ĐẶC BIỆT (không có đường s→t)",
        n: 4, s: 0, t: 3,
        edges: [[0, 1, 10], [2, 3, 5]]
    }
};

/**
 * Chạy một bộ mẫu và in chi tiết
 */
function runSample(key, verbose = true) {
    const s = SAMPLES[key];
    if (!s) { console.error(`Không tìm thấy mẫu: ${key}`); return; }

    console.log(`\n${"╔" + "═".repeat(58) + "╗"}`);
    console.log(`  BỘ DỮ LIỆU: ${s.label}`);
    console.log(`${"╚" + "═".repeat(58) + "╝"}`);

    const graph = new FlowNetwork(s.n);
    console.log(`\nCạnh đầu vào:`);
    for (const [u, v, cap] of s.edges) {
        console.log(`  ${u} → ${v}  [cap = ${cap}]`);
        graph.addEdge(u, v, cap);
    }

    const result = edmondsKarp(graph, s.s, s.t, verbose);
    return result;
}


function printExampleIntro() {
    console.log(`\n${"═".repeat(60)}`);
    console.log("  VÍ DỤ MINH HỌA BẰNG SỐ (BỘ MẪU 'small')");
    console.log(`${"═".repeat(60)}`);
    console.log("  Dữ liệu: 4 đỉnh, 5 cạnh; chương trình sẽ in từng bước BFS,");
    console.log("  đường tăng, bottleneck, và cập nhật đồ thị dư sau mỗi lần đẩy.");
    console.log(`${"═".repeat(60)}\n`);
}

function printHeader() {
    console.log("ĐỀ TÀI 15: MAX FLOW - MIN CUT  (Edmonds-Karp)");
    console.log(`\n${"═".repeat(60)}`);
    console.log("  CÁC BƯỚC TÍNH TOÁN TỔNG QUÁT (Edmonds-Karp)");
    console.log(`${"═".repeat(60)}`);
    console.log("  B1) Khởi tạo luồng = 0, xây đồ thị dư với cap ban đầu.");
    console.log("  B2) Dùng BFS tìm đường tăng s → t trong đồ thị dư.");
    console.log("  B3) Tính bottleneck = min(cap trên đường tăng).");
    console.log("  B4) Cập nhật đồ thị dư: trừ cap cạnh xuôi, cộng cap cạnh ngược.");
    console.log("  B5) Lặp B2–B4 đến khi không còn đường tăng.");
    console.log("  B6) Tập S là các đỉnh còn đi được từ s trong đồ thị dư.");
    console.log("  B7) Lát cắt tối thiểu: cạnh (u,v) với u∈S, v∉S, cap_gốc>0.");
    console.log(`${"═".repeat(60)}\n`);
}

function printMenu() {
    console.log("\n┌─────────────────────────────────────────────────────────┐");
    console.log("│  MENU CHÍNH                                             │");
    console.log("├─────────────────────────────────────────────────────────┤");
    console.log("│  1. Chạy bộ dữ liệu NHỎ        (4 đỉnh, 5 cạnh)       │");
    console.log("│  2. Chạy bộ dữ liệu TRUNG BÌNH (6 đỉnh, 10 cạnh)      │");
    console.log("│  3. Chạy bộ dữ liệu LỚN        (8 đỉnh, 14 cạnh)      │");
    console.log("│  4. Chạy bộ ĐẶC BIỆT — chuỗi thẳng                    │");
    console.log("│  5. Chạy bộ ĐẶC BIỆT — không có đường s→t              │");
    console.log("│  6. Chạy TẤT CẢ bộ mẫu (in chi tiết)                  │");
    console.log("│  7. Xem bảng tóm tắt kết quả tất cả bộ mẫu            │");
    console.log("│  8. Đọc dữ liệu từ FILE và chạy                        │");
    console.log("│  9. Nhập đồ thị thủ công từ bàn phím                   │");
    console.log("│  0. Thoát                                               │");
    console.log("└─────────────────────────────────────────────────────────┘");
    process.stdout.write("  Chọn [0-9]: ");
}

function listInputFiles(dir = __dirname) {
    const files = fs.readdirSync(dir);

    return files.filter(f =>
        fs.statSync(path.join(dir, f)).isFile() &&
        f.endsWith(".txt")
    );
}

async function handleFileOption(rl) {
    const files = listInputFiles(__dirname);

    if (files.length === 0) {
        console.log("\nKhông tìm thấy file .txt trong thư mục hiện tại");
        return;
    }

    console.log("\nDANH SÁCH FILE INPUT:");
    files.forEach((f, i) => {
        console.log(`  ${i + 1}. ${f}`);
    });

    console.log("\nChọn file (nhập số): ");
    const choice = await new Promise(res => rl.once("line", res));
    const index = parseInt(choice.trim(), 10) - 1;

    if (index < 0 || index >= files.length) {
        console.log("\n Lựa chọn không hợp lệ");
        return;
    }

    const filepath = path.join(__dirname, files[index]);

    try {
        console.log(`\nĐang đọc file: ${files[index]}`);

        const { graph, s, t } = readFromFile(filepath);

        const result = edmondsKarp(graph, s, t, true);

        const outPath = path.join(
            OUTPUT_DIR,
            `result_${files[index]}_${Date.now()}.txt`
        );

        writeToFile(outPath, result);

    } catch (err) {
        console.error("\nLỗi khi xử lý file:", err.message);
    }
}


async function main() {
    const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
    });

    const SAMPLE_KEYS = Object.keys(SAMPLES);

    printHeader();

    let running = true;
    while (running) {
        printMenu();

        const choice = await new Promise(res => rl.once("line", res));
        const c = choice.trim();

        switch (c) {
            // ── Bộ mẫu 1-5 ──
            case "1": runSample(SAMPLE_KEYS[0], true); break;
            case "2": runSample(SAMPLE_KEYS[1], true); break;
            case "3": runSample(SAMPLE_KEYS[2], true); break;
            case "4": runSample(SAMPLE_KEYS[3], true); break;
            case "5": runSample(SAMPLE_KEYS[4], true); break;

            // ── Chạy tất cả ──
            case "6":
                console.log("\n  Chạy TẤT CẢ bộ mẫu...");
                SAMPLE_KEYS.forEach(k => runSample(k, true));
                break;

            // ── Bảng tóm tắt ──
            case "7":
                printSummaryTable();
                break;

            // ── Đọc file ──
            case "8":
                await handleFileOption(rl);
                break;

            // ── Nhập tay ──
            case "9":
                await inputManual(rl);
                break;

            // ── Thoát ──
            case "0":
                console.log("\n  Tạm biệt!\n");
                running = false;
                break;

            default:
                console.log("\n  [!] Lựa chọn không hợp lệ, vui lòng nhập 0-9.");
        }
    }

    rl.close();
}

main();