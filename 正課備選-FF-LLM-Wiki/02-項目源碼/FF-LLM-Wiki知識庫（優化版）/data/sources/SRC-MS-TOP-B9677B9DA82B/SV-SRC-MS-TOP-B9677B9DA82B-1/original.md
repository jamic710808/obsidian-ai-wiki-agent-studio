---
title: "演算法與程式設計題｜樹、圖與遍歷"
category: "coding"
topic: "樹、圖與遍歷"
questionCount: 16
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜樹、圖與遍歷

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 樹、圖與遍歷**」專題下全部 **16 篇已作答精華題解**（繁體中文版）。

---

## [Q-0674] 求島嶼數量。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0674
- **考點聚焦**：連通分量計數與訪問標記。遍歷網格遇未訪問陸地就計一個島，並 DFS/BFS 標記整塊四向連通區域；後續跳過已訪格。

## 核心回答

把陸地格子看作圖的節點，上下左右相鄰的陸地之間有邊，**島嶼數量就是陸地連通分量的數量**。

遍歷整個網格，每遇到一塊尚未訪問的陸地，就將島嶼數加一，並用 `BFS` 或 `DFS` 標記與它連通的全部陸地。後續掃描再遇到這些格子時直接跳過，因此每座島只計數一次。

下面採用迭代 `BFS`，避免大島嶼造成遞迴呼叫過深。對於 m 行 n 列網格，時間複雜度為 O(mn)，使用訪問陣列和佇列時，額外空間複雜度為 O(mn)。

## 輸入約定與例子

按力扣 200 的常見約定，輸入是矩形字元網格，`'1'` 表示陸地，`'0'` 表示水。只計算上下左右四鄰接，對角線相接不算連通；位於網格邊緣的陸地仍然可以構成島嶼。以下實現還將空網格、零列網格的結果定義為 0。

例如：

```text
1 1 0 0 1
1 0 0 0 1
0 0 1 0 0
```

左上角、右側和底部中間分別形成一座島，結果為 3。注意底部的單格不能因為與其他陸地“看起來很近”就併入同一座島，必須存在四鄰接的陸地路徑。

## Python 實現：迭代 BFS

這版使用獨立的 `visited`，保留原網格內容。

```python
from collections import deque


def num_islands(grid: list[list[str]]) -> int:
    if not grid or not grid[0]:
        return 0

    rows, cols = len(grid), len(grid[0])
    visited = [[False] * cols for _ in range(rows)]
    directions = ((1, 0), (-1, 0), (0, 1), (0, -1))
    islands = 0

    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != "1" or visited[r][c]:
                continue

            islands += 1
            visited[r][c] = True
            queue = deque([(r, c)])

            while queue:
                x, y = queue.popleft()
                for dx, dy in directions:
                    nx, ny = x + dx, y + dy
                    if (
                        0 <= nx < rows
                        and 0 <= ny < cols
                        and grid[nx][ny] == "1"
                        and not visited[nx][ny]
                    ):
                        visited[nx][ny] = True
                        queue.append((nx, ny))

    return islands
```

呼叫示例：

```python
grid = [list("11001"), list("10001"), list("00100")]
print(num_islands(grid))  # 3
```

如果輸入使用整數 `1`、`0`，將判斷中的 `"1"` 改為 `1`，不要把字元與整數混用。實現按矩形網格約定訪問；不規則行長度需要另行定義輸入規則。

### 為什麼在入隊時標記

一個格子可能被多個相鄰格子發現。如果等到出隊才標記，它尚在佇列中時，其他鄰居還會把它再次加入。這裡在首次發現併入隊時就設定 `visited`，保證每塊陸地最多入隊一次。

`Python` 使用 `deque.popleft()` 取隊首，避免 `list.pop(0)` 搬移後續元素。佇列不設定 `maxlen`，否則容量滿時可能丟棄尚未處理的格子。

## 正確性與複雜度

一次 `BFS` 從陸地出發，只沿相鄰陸地擴充套件，因此不會跨水域走到另一座島；另一方面，凡是與起點存在陸地路徑的格子，都會隨著路徑上的節點被依次發現。所以這次搜尋恰好標記起點所在的一整座島。

掃描時，已統計島嶼的全部陸地都已標記，不能再次觸發計數；未統計的島嶼至少有一個格子會被掃描到，並觸發一次搜尋。因此計數既不重複，也不遺漏。

外層掃描檢查 mn 個格子。每塊陸地最多入隊、出隊一次，最多檢查四個方向，因此總時間為 O(mn)，不是“外層遍歷 × 每次搜尋整張圖”。

`visited` 佔 O(mn)；佇列最壞也可用 O(mn) 作為上界，合計額外空間為 O(mn)。迭代遍歷避免的是遞迴深度限制，並不意味著不需要儲存待訪問節點。

## 可以修改原圖時怎樣處理

如果允許改變輸入，可以在發現陸地時直接將 `'1'` 改成 `'0'`，利用原網格記錄訪問狀態，省去獨立 `visited`。修改同樣要在首次入隊時完成。

這種方式會破壞原始資料，呼叫方後續再讀取網格時看到的是修改後的結果。如果先複製網格再修改，複製本身仍需要 O(mn) 空間；即使直接修改原圖，`BFS` 佇列也有額外空間，不能將整套解法寫成 O(1)。

## 常見追問

**怎樣改成迭代 `DFS`？**

將 `queue = deque([(r, c)])` 改為 `queue = [(r, c)]`，將 `queue.popleft()` 改為 `queue.pop()`，其餘“發現即標記、加入待訪問容器”的邏輯保持不變，就變成顯式棧遍歷。求連通分量不依賴按層順序，因此兩者得到相同計數。

**如果斜對角也算連通呢？**

把方向陣列擴充套件為八個方向，加入四個對角方向。計數和標記機制不變。例如只有左上、右下兩塊陸地的 2×2 網格，四鄰接答案為 2，八鄰接答案為 1。

**能否只掃描每格的左邊和上邊來直接計數？**

只根據是否存在左、上陸地決定加一，可能把之後連起來的區域重複計數。如果採用並查集，則可以只檢查左、上兩條已經出現的邊，但需要真正合並不同集合並維護連通分量數。單次靜態計數通常用 `BFS` 或 `DFS` 更直接。

## 參考資料

- 國內：[程式碼隨想錄：島嶼數量的廣度優先搜尋](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/kamacoder/0099.岛屿的数量广搜.md)：借鑑未訪問陸地觸發計數及入隊即標記，說明正文中避免重複搜尋和重複入隊的方法；原文 ACM 輸入是整數，本文采用字元網格介面。
- 國內：[labuladong：DFS 演算法秒殺島嶼系列題目](https://www.cnblogs.com/labuladong/p/15873813.html)：參考網格轉圖、四方向及原地淹沒的解釋，說明正文中 visited 與修改原網格的取捨。
- 國內：[OI Wiki：BFS（圖論）](https://oi-wiki.org/graph/bfs/)：依據佇列遍歷、訪問標記與連通塊搜尋，解釋正文中每座島只計一次及總時間 O(mn) 的原因。
- 國外：[LeetCode：200. Number of Islands](https://leetcode.com/problems/number-of-islands/description/)：依據原題字元陸地、水與水平垂直連線的定義，確定正文中矩形輸入、四鄰接及邊緣島嶼的處理。
- 國外：[Python 官方文件：collections.deque](https://docs.python.org/3/library/collections.html#collections.deque)：兩端加入、彈出的複雜度及 `maxlen` 的行為，解釋 BFS 為什麼使用無容量上限的 `deque`，以及 `popleft()` 與 `list.pop(0)` 的區別。

---

## [Q-0069] 實現二叉樹的層序遍歷。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0069
- **考點聚焦**：佇列遍歷與層級邊界。用佇列儲存待訪問節點，每輪固定當前佇列長度，取出該層併入隊子節點；空樹返回空結果。

## 核心回答

**層序遍歷用佇列做廣度優先搜尋，按從上到下、每層從左到右的順序訪問節點。** 根節點先入隊，每次從隊首取出節點，再依次把非空左孩子、右孩子加入隊尾。

如果結果需要按層分組，每輪先記錄當前佇列長度，只處理這麼多個節點；本輪加入的孩子留到下一輪。空樹返回空列表。每個節點入隊、出隊各一次，時間複雜度為 O(n)；輔助佇列佔 O(w)，w 為最大層寬，儲存全部結果另需 O(n)。

## Python 實現

下面返回按層分組的節點值，使用 `Python` 3.10 及以上版本。

```python
from __future__ import annotations

from collections import deque
from dataclasses import dataclass


@dataclass
class TreeNode:
    val: int
    left: TreeNode | None = None
    right: TreeNode | None = None


def level_order(root: TreeNode | None) -> list[list[int]]:
    if root is None:
        return []

    queue = deque([root])
    levels = []
    while queue:
        level_size = len(queue)
        values = []
        for _ in range(level_size):
            node = queue.popleft()
            values.append(node.val)
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)
        levels.append(values)
    return levels


root = TreeNode(1, TreeNode(2, right=TreeNode(4)), TreeNode(3))
assert level_order(root) == [[1], [2, 3], [4]]
assert level_order(None) == []
```

## 為什麼先記錄本層長度

在例子中，佇列按以下過程變化，隊首寫在左邊：

- 第一輪開始：`[1]`，本層只有一個節點。處理 1 後，佇列變成 `[2, 3]`，得到第一層 `[1]`。
- 第二輪開始：`[2, 3]`，固定本層長度為 2。處理 2 後加入 4，佇列是 `[3, 4]`；接著只處理 3，將 4 留給下一輪，得到 `[2, 3]`。
- 第三輪開始：`[4]`，得到 `[4]`，佇列清空。

因此，**外層迴圈開始時佇列儲存當前層；內層執行期間可能混有當前層剩餘節點與下一層節點**。如果內層一直處理到佇列為空，剛加入的孩子也會被算進當前層，分層就丟失了。

左孩子先入隊保證同一父節點的孩子從左到右訪問；父節點本身按從左到右出隊，又保證不同父節點的孩子保持正確順序。

## 複雜度與邊界

每個節點只處理一次，每條父子邊只檢查一次，所以總時間為 O(n)。`Python` 的 `deque.append` 和 `popleft` 適合佇列兩端操作；若用列表反覆 `pop(0)`，移動剩餘元素可能使總開銷在寬樹上達到 O(n²)。

佇列會短暫混合相鄰兩層，空間與最大層寬同階，為 O(w)，最壞 O(n)。單鏈樹只有一個待處理節點，但返回結果仍包含全部 n 個值，因此不能把總空間也寫成 O(1)。

實現要覆蓋空樹、單節點、只有一側孩子、不滿二叉樹、重複值和零值。是否存在節點應檢查節點引用，而不是用 `node.val` 的真假判斷。輸入按正常二叉樹處理，孩子關係沒有環且每個非根節點只有一個父節點。

## 常見追問

**只需要一維訪問序列呢？** 出隊時直接把值加入同一個結果列表，不必記錄每層長度。若已經得到分層結果，也可以按層展開。

**能用 DFS 返回相同分層結果嗎？** 可以在遞迴時攜帶深度，將值加入對應深度的列表，並先遍歷左子樹再遍歷右子樹。這樣能得到分層輸出，但實際訪問過程仍是 DFS，遞迴棧佔 O(h)，h 為樹高；層數很深時還需考慮遞迴深度。

**遍歷一般圖還可以不判重嗎？** 樹的孩子關係中不會重複到達同一節點；一般圖可能有環或多條路徑，通常要在節點入隊時標記已發現，避免重複入隊。

## 參考資料

- 國內：[Krahets / Hello 演算法：二叉樹遍歷](https://www.hello-algo.com/chapter_tree/binary_tree_traversal/)：層序遍歷的佇列過程和複雜度分析說明 FIFO 為什麼能逐層推進；本文進一步加入空樹處理與按層分組。
- 國內：[Doocs：二叉樹的層序遍歷](https://github.com/doocs/leetcode/blob/main/solution/0100-0199/0102.Binary%20Tree%20Level%20Order%20Traversal/README.md)：依據每輪固定佇列長度的 BFS 實現，解釋正文中新入隊孩子為何必須留到下一層。
- 國內：[OI Wiki：BFS](https://oi-wiki.org/graph/bfs/)：借鑑一般圖逐層擴充套件時的發現標記，說明正文中樹遍歷與一般圖判重要求的區別。
- 國外：[Pat Morin：BinaryTree — A Basic Binary Tree](https://opendatastructures.org/ods-python/6_1_BinaryTree_Basic_Binary.html)：廣度優先遍歷部分從根節點入隊、依次加入左右孩子，解釋節點訪問順序與佇列操作的關係。
- 國外：[Python 官方文件：deque](https://docs.python.org/3/library/collections.html#collections.deque)：兩端新增、彈出的效能與列表頭部刪除的代價，說明本實現選擇 `deque` 的原因。

---

## [Q-26105] 求一棵二叉樹中的最大路徑和。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-26105
- **考點聚焦**：用後序遍歷區分向父節點返回的單邊路徑與節點處的完整路徑。

## 核心回答

**用後序遍歷。每個節點算兩件事：以它為最高點的完整路徑，以及能接到父節點的一條向下鏈。** 完整路徑可以從左子樹穿過當前節點接到右子樹，左右兩側各取一條有正收益的鏈。返回給父節點時只能接收益較高的一側，因為加上往父節點的邊以後，當前節點最多還能接一條邊。列舉所有節點作為最高點，用完整路徑的和更新答案。

題目裡的路徑至少含一個節點，端點可在任意位置。路徑經過了哪些邊由父子關係決定。全是負數時，結果是值最大的那個節點。

## 狀態與轉移

設 `down(u)` 是從節點 `u` 向下走、且包含 `u` 的最大路徑和。處理完孩子後，令 `left = max(0, down(u.left))`、`right = max(0, down(u.right))`，空孩子貢獻 0。

- 更新答案用 `u.val + left + right`。兩條子鏈可以同時接，當前節點是這條路徑中離根最近的節點。
- 向父節點返回 `u.val + max(left, right)`。如果兩條子連結到父節點，當前節點會連出三條邊，無法組成路徑。

每條非空路徑都有唯一的最高點，並且最多使用該點的兩個孩子。孩子貢獻取正值部分，相當於允許在當前點直接停下。於是對每個最高點取到它對應的最大路徑和，再對所有最高點取最大值，就涵蓋了全樹。

## Python 實現

```python
class TreeNode:
    def __init__(self, val: int, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def max_path_sum(root: TreeNode | None) -> int:
    if root is None:
        raise ValueError("a nonempty tree is required")

    best = root.val
    stack = [(root, False)]
    gains = {}

    while stack:
        node, children_done = stack.pop()
        if not children_done:
            stack.append((node, True))
            if node.right is not None:
                stack.append((node.right, False))
            if node.left is not None:
                stack.append((node.left, False))
            continue

        left = max(0, gains.pop(node.left, 0))
        right = max(0, gains.pop(node.right, 0))
        best = max(best, node.val + left + right)
        gains[node] = node.val + max(left, right)

    return best
```

以根為 `-8`、其左右孩子為 `1` 和 `4` 為例。若 `4` 下面還有兩個葉子 `2`、`3`，在 `4` 處候選為 `2 + 4 + 3 = 9`，返回給根的貢獻是 `4 + 3 = 7`。根處候選是 `-8 + 1 + 7 = 0`，答案仍為 9。若只有一個 `-8`，答案就是 `-8`。

每個節點最多進棧兩次，耗時 O(n)。顯式棧沿樹深度儲存待處理狀態。每個未完成的祖先至多留下一條已完成子鏈的貢獻，父節點讀取時立即刪除，額外空間為 O(h)，其中 `h` 是樹高。也可以遞迴表達同樣的狀態，使用顯式棧能處理鏈狀樹超過 Python 預設遞迴深度的情況。這裡約定空樹無合法路徑，主動報錯。

## 參考資料

- 國內：[Doocs · 124. 二叉樹中的最大路徑和](https://leetcode.doocs.org/lc/124/)：核對非空簡單路徑的約束及左右負貢獻的處理。
- 國內：[寒楓的開荒地 · 二叉樹中的最大路徑和](https://docs.hanphone.cn/code-training/problems/leetcode/124.html)：參考用唯一最高點劃分候選和全負數邊界。
- 國內：[Junhao · LC124 簡潔 Python 實現](https://leetcode.cn/problems/binary-tree-maximum-path-sum/solutions/329239/lc124-jian-ji-pythonshi-xian-by-jhhuang/)：對照遞迴中的單邊返回和答案初始化。
- 國內：[技術棧 · 每日演算法 124](https://jishuzhan.net/article/2002663918142029826)：核對狀態計算的後序與樹高複雜度。
- 國外：[WalkCCC · Binary Tree Maximum Path Sum](https://walkccc.me/LeetCode/problems/124/)：交叉檢查完整路徑與向下貢獻的兩條轉移式。
- 國外：[GeeksforGeeks · Maximum Path Sum in a Binary Tree](https://www.geeksforgeeks.org/dsa/find-maximum-path-sum-in-a-binary-tree/)：對照負節點與最優路徑不經過根的示例。

---

## [Q-3362] 實現二叉樹的右檢視。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3362
- **考點聚焦**：層末節點與右優先遍歷。按層BFS取每層最後節點，或右優先DFS首次進入深度時記錄；空樹返回空，區別右檢視與只取所有右孩子。

## 核心回答

**用廣度優先搜尋按層遍歷，每層從左到右，取最右邊節點的值。** 根節點先入隊。每輪開始時，佇列裡恰好是當前層的所有節點，直接記錄隊尾的值。再按本輪開始時的佇列長度依次出隊，把非空的左、右孩子按這個順序入隊，留給下一輪。空樹返回空列表。

右子樹如果比左子樹淺，左子樹更深處的節點仍可能被看見。如下面的樹，右檢視為 `[8, 5, -2, 9]`。

```text
      8
     / \
    0   5
   /
 -2
   \
    9
```

## Python 實現

```python
from __future__ import annotations

from collections import deque
from dataclasses import dataclass


@dataclass
class TreeNode:
    val: int
    left: TreeNode | None = None
    right: TreeNode | None = None


def right_side_view(root: TreeNode | None) -> list[int]:
    if root is None:
        return []

    queue = deque([root])
    visible = []
    while queue:
        level_size = len(queue)
        visible.append(queue[-1].val)

        for _ in range(level_size):
            node = queue.popleft()
            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)

    return visible


root = TreeNode(8, TreeNode(0, TreeNode(-2, right=TreeNode(9))), TreeNode(5))
assert right_side_view(root) == [8, 5, -2, 9]
assert right_side_view(None) == []
assert right_side_view(TreeNode(0, left=TreeNode(0))) == [0, 0]
```

## 為什麼每輪開始可以直接取隊尾？

根節點獨佔第一層，結論成立。假設某輪開始時節點都來自同一層，並且從左到右排列，那麼父節點會按這個順序出隊。每個父節點又先加入左孩子，再加入右孩子，所以下一層也會從左到右入隊。固定 `level_size` 後，本輪會恰好取完當前層，下一輪開始時隊尾就又是最右節點。

例如第二輪的佇列是 `[0, 5]`，先記錄 `5`。處理 `0` 後佇列一度變成 `[5, -2]`，此時隊尾的 `-2` 已經屬於下一層。取隊尾要在本輪出隊之前進行。

## 複雜度與追問

每個節點進出隊各一次，時間為 **O(n)**。設最寬的一層有 `w` 個節點，佇列最多同時裝著相鄰兩層的部分節點，輔助空間為 **O(w)**。設樹有 `h` 層，結果另佔 **O(h)**。重複值可以在不同層分別保留，選節點只看位置。

也可以用 DFS，攜帶深度，先遍歷右子樹，再遍歷左子樹。某個深度第一次到達的節點就是該層最右節點。時間仍為 O(n)，遞迴棧佔 O(h)。樹很深時，可用佇列版本避開遞迴深度限制。

## 參考資料

- 國內：[程式碼隨想錄：二叉樹的右檢視](https://programmercarl.com/hot100/0199.binary-tree-right-side-view.html)：參考每層固定佇列長度，定位本層的最右節點。
- 國內：[Doocs：二叉樹的右檢視](https://leetcode.doocs.org/lc/199/)：參考先右後左入隊時應取隊首，核對入隊順序與選取一端的關係。
- 國內：[liweiwei1419：二叉樹的右檢視題解](https://liweiwei1419.github.io/leetcode-solution-blog/leetcode-problemset/tree/0199-binary-tree-right-side-view.html)：參考處理整層之前讀隊尾，以及 DFS 中首次到達一個深度時記錄節點。
- 國內：[PhilFan's Notebook：二叉樹的右檢視](https://note.philfan.cn/CS/LeetCode/DS/tree/problems/199-binary-tree-right-side-view)：參考按最大層寬估算 BFS 輔助空間，並另計按層返回的結果。
- 國外：[NeetCode：Binary Tree Right Side View](https://neetcode.io/solutions/binary-tree-right-side-view)：根據常見錯誤一節設計右子樹較淺的例子，驗證深入左子樹的可見節點。
- 國外：[Pat Morin：Open Data Structures，BinaryTree](https://opendatastructures.org/ods-python/6_1_BinaryTree_Basic_Binary.html)：參考父節點的出隊順序與左右孩子的入隊順序，說明下一層保持從左到右。

---

## [Q-6172] 實現二叉樹的鋸齒形層序遍歷。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6172
- **考點聚焦**：逐層遍歷與方向切換。用佇列逐層取固定節點數，偶數層順序寫、奇數層倒序寫，孩子仍按固定左右順序入隊。

## 核心回答

我會用佇列逐層取節點，用一個變數記錄當前層的輸出方向。每輪開始先記下這一層有多少個節點，只從隊首取這麼多個。孩子始終按先左、後右加入隊尾。第一層的結果從左往右寫，第二層從右往左寫，之後每處理完一層再換方向。空樹返回空列表。

例如根節點是 `1`，第二層從左到右是 `2, 3`。如果 `2` 只有右孩子 `4`，而 `3` 有左孩子 `5` 和右孩子 `6`，結果是 `[[1], [3, 2], [4, 5, 6]]`。第二層雖然輸出 `3, 2`，但第三層的佇列仍保持 `4, 5, 6`。

## Python 實現

```python
from __future__ import annotations

from collections import deque


class TreeNode:
    def __init__(
        self,
        val: int,
        left: TreeNode | None = None,
        right: TreeNode | None = None,
    ):
        self.val = val
        self.left = left
        self.right = right


def zigzag_level_order(root: TreeNode | None) -> list[list[int]]:
    if root is None:
        return []

    queue = deque([root])
    levels = []
    left_to_right = True

    while queue:
        width = len(queue)
        values = [0] * width

        for offset in range(width):
            node = queue.popleft()
            index = offset if left_to_right else width - 1 - offset
            values[index] = node.val

            if node.left is not None:
                queue.append(node.left)
            if node.right is not None:
                queue.append(node.right)

        levels.append(values)
        left_to_right = not left_to_right

    return levels
```

每輪開始時，佇列恰好儲存本層所有節點，且按從左到右排列。父節點從左到右出隊，各自又先放左孩子，再放右孩子，所以下一層也按從左到右進隊。需要倒序時，第 `offset` 個出隊節點寫到本層的 `width - 1 - offset` 處即可。若只把奇數下標層的孩子改成先右後左入隊，改變的是下一層的排列，當前層的輸出順序仍舊相同。

## 複雜度

設樹有 `n` 個節點，最大層寬為 `w`。每個節點入隊、出隊各一次，`deque` 的隊首彈出和隊尾加入均為常數級，寫入結果也只做一次，總時間為 `O(n)`。佇列至多混有相鄰兩層，最多容納 `2w` 個節點引用，所以輔助空間為 `O(w)`，輸出另佔 `O(n)`。

也可以先順序收集本層的值，再按需要整體反轉這一層，時間仍是 `O(n)`。使用普通 Python 列表時，倒序層逐個在頭部插入會反覆移動已有元素，寬度為 `w` 的一層就可能花 `O(w²)`。

## 參考資料

- 國內：[Doocs 開源社群：二叉樹的鋸齒形層序遍歷](https://leetcode.doocs.org/lc/103/)：用於核對第一層從左向右，以及每層用一個方向標記控制結果的順序。
- 國內：[D瓜哥：二叉樹的鋸齒形層序遍歷](https://diguage.github.io/leetcode/0103-binary-tree-zigzag-level-order-traversal.html)：用於確認改變本層結果排列時，子節點仍可以固定先左後右入隊。
- 國內：[稚園：Java 層序遍歷改進](https://blog.nowcoder.net/n/24186fe5a628499fa2218c8578fc4afe)：用於核對每層開頭只讀取一次佇列長度，逐個處理本輪原有節點。
- 國內：[程式碼隨想錄：二叉樹的層序遍歷](https://programmercarl.com/algo/binary-tree/0102-binary-tree-level-order-traversal.html)：用於核對隊首取父節點、隊尾存下一層的順序，以及空樹返回約定。
- 國外：[NeetCode：Binary Tree Zigzag Level Order Traversal](https://neetcode.io/solutions/binary-tree-zigzag-level-order-traversal)：用於核對倒序寫入的下標公式，以及錯把孩子入隊方向當成輸出方向的問題。
- 國外：[Python 軟體基金會：collections.deque](https://docs.python.org/3.14/library/collections.html#collections.deque)：用於說明雙端佇列的兩端操作複雜度，以及列表頭部插入需要移動元素。

---

## [Q-3158] 根據前序和中序遍歷重建二叉樹。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3158
- **考點聚焦**：根定位與左右區間遞迴。前序首項確定根，在中序找到左右分界，按區間遞迴建左右樹；用值到中序位置對映提速，通常假設節點值唯一。

## 核心回答

假設兩個序列來自同一棵樹，且節點值互不相同。前序是根、左、右，所以當前前序區間的第一個值就是根。中序是左、根、右，所以在中序找到根後，根左邊的元素就是左子樹，右邊的就是右子樹。知道左子樹有幾個節點，就能從前序裡跳過根和整個左子樹，直接找到右子樹的起點。對兩個子區間重複這個過程即可。

例如前序是 `[4, 9, 7, 2, 6]`，中序是 `[9, 7, 4, 6, 2]`。根是 `4`，它在中序中的左邊有兩個節點，所以前序緊跟著的 `[9, 7]` 屬於左子樹，`[2, 6]` 屬於右子樹。繼續切分，會得到 `9` 的右孩子是 `7`，`2` 的左孩子是 `6`。

## Python 實現

中序區間統一採用左閉右開。先建立“節點值 → 中序下標”的索引，避免反覆掃描陣列。每個棧條目記住已建好的子樹根、該子樹的前序起點和中序區間，再按這三個資訊給它掛孩子。用顯式棧儲存區間，可以處理很深的樹。

```python
class Node:
    def __init__(self, value: int):
        self.value = value
        self.left = None
        self.right = None


def build_tree(preorder: list[int], inorder: list[int]) -> Node | None:
    if not preorder:
        return None

    positions = {value: i for i, value in enumerate(inorder)}
    root = Node(preorder[0])
    pending = [(root, 0, 0, len(inorder))]

    while pending:
        node, pre_start, left, right = pending.pop()
        pivot = positions[node.value]
        left_size = pivot - left

        if pivot + 1 < right:
            right_start = pre_start + 1 + left_size
            node.right = Node(preorder[right_start])
            pending.append((node.right, right_start, pivot + 1, right))

        if left < pivot:
            left_start = pre_start + 1
            node.left = Node(preorder[left_start])
            pending.append((node.left, left_start, left, pivot))

    return root
```

## 為什麼能唯一還原？

節點值互不相同，根就只能把當前中序區間切在一個位置。左右子樹的節點數確定後，前序裡的兩個區間也隨之確定。每個子問題都遵循相同規則，空區間對應空子樹，所以逐層都只有一種構造結果。如果允許重複值，例如兩份序列都是 `[1, 1]`，第二個節點放在根的左邊或右邊都能得到相同序列，樹形就可能不唯一。

設節點數為 `n`、樹高為 `h`。預建索引後，每個節點平均常數時間定位，平均總時間為 `O(n)`。索引佔 `O(n)`，棧中只積壓深度優先路徑上尚待處理的子樹，最多佔 `O(h)`，所以輔助空間為 `O(n)`。返回的樹另外佔 `O(n)` 空間。

## 參考資料

- 國內：[呂雲翔等：資料結構（Python 版）· 樹結構](https://www.tup.tsinghua.edu.cn/upload/books/yz/100257-01.pdf#page=11)：用於核對左右子樹對應的兩段前序和中序，以及怎樣對子區間繼續構造。
- 國內：[Doocs 開源社群：從前序與中序遍歷序列構造二叉樹](https://leetcode.doocs.org/lc/105/)：用於核對左右前序起點的下標推導及用雜湊表預處理。
- 國內：[程式碼隨想錄：從前序與中序遍歷序列構造二叉樹](https://programmercarl.com/hot100/0105.construct-binary-tree-from-preorder-and-inorder-traversal.html)：用於核對左閉右開區間和空子樹的判斷。
- 國內：[OI Wiki：樹基礎](https://oi-wiki.org/graph/tree-basic/)：用於核對前序從根開始、中序按根劃出左右子樹的遞迴關係。
- 國外：[Cornell CS 2110：Trees and Their Iterators](https://courses.cs.cornell.edu/courses/cs2110/2026fa/lectures/lec16/)：用於核對可唯一重建要求有可區分的節點值。
- 國外：[NeetCode：Construct Binary Tree from Preorder and Inorder Traversal](https://neetcode.io/solutions/construct-binary-tree-from-preorder-and-inorder-traversal)：用於核對使用索引而不切片，以及省去每層線性查詢的效果。

---

## [Q-3197] 紅黑樹是什麼，如何保持平衡，其效率特點如何？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3197
- **考點聚焦**：顏色約束、旋轉與樹高。紅黑樹用顏色與黑高等約束保證樹高O(log n)，插刪後旋轉和變色修復；比嚴格平衡樹更新更寬鬆，查詢插刪仍有對數界。
- **別名關鍵詞**：Q-3562

## 核心回答

**紅黑樹是一種自平衡二叉搜尋樹。** 鍵仍按左小右大的規則存放。它給節點加上紅、黑兩種顏色，要求連續兩個節點不能都為紅色，而且從一個節點走到它下面的任何空葉子，經過的黑節點數都相同。這兩個約束限制了路徑長度，把樹高控制在 O(log n)。

查詢照普通二叉搜尋樹執行。插入和刪除先按二叉搜尋樹的規則調整節點，再用變色和旋轉修復顏色與黑高。旋轉只調整區域性結構，保持鍵的中序順序。由於整個過程只沿一條路徑定位和向上修復，查詢、插入和刪除的最壞時間都是 O(log n)。

## 黑高如何限制樹高？

採用常見的五條性質：節點是紅色或黑色，根為黑色，空子指標視為黑色的 NIL 葉子，紅節點的孩子都是黑色，從同一節點到任意後代 NIL 的路徑包含相同數量的黑節點。

把某節點到 NIL 的共同黑節點數稱為**黑高**，這裡排除出發節點、包含 NIL。設整棵樹有 n 個存鍵的節點，根的黑高為 b。黑節點計數相同，意味著每條根到 NIL 的路徑都至少有 b 條邊。由於紅色不能相鄰，且路徑以黑色 NIL 結束，最長路徑至多有 2b 條邊。又因為最短路徑至少有 b 條邊，深度小於 b 的各層都由存鍵節點填滿，故 `n >= 2^b - 1`。合起來，根到最深 NIL 的距離不超過 2 log₂(n + 1)。

## 插入和刪除分別修什麼？

**插入先處理相鄰紅節點。** 新節點先染紅，這樣經過它的路徑黑節點數不變。父節點是黑色時可以結束。父節點為紅色時看叔節點，也就是父節點的兄弟。

- **叔節點為紅色。** 把父、叔染黑，把祖父染紅。祖父以下各路徑的黑節點總數保持一致，然後從祖父繼續檢查相鄰紅節點。
- **叔節點為黑色或 NIL。** 若新節點、父節點、祖父形成折線，先旋轉父節點把折線轉成直線，再旋轉祖父，並按新結構變色。

插入修復結束時把根染黑。給根變色會同時影響從根出發的所有路徑，各路徑的黑節點數仍相同。

例如樹中已有黑色根 10 和紅色左孩子 5，插入 1 會形成相鄰的兩個紅節點。叔節點是黑色 NIL，因此右旋 10，再把 5 染黑、10 染紅。修復後根為 5，左右孩子分別為紅色的 1 和 10，中序順序仍是 1、5、10。

**刪除關注少了一層黑色的路徑。** 如果要刪的節點有兩個孩子，可以用中序後繼的鍵替代，再取走後繼原位置的節點。判斷修復需要看實際取走的節點顏色。取走紅節點時黑高保持，黑節點由紅孩子頂替時可把孩子染黑。若取走黑色葉子導致一側少一個黑節點，就看兄弟的顏色及其子節點。

- 紅色兄弟先透過旋轉和變色轉為黑色兄弟的情況。
- 黑色兄弟的兩個孩子也為黑色時，把兄弟染紅，使父節點下面兩側的黑節點數一致，再檢查父節點能否吸收這層缺口。若父節點為紅，可以染黑結束，否則缺口繼續向上。
- 黑色兄弟帶紅孩子時，透過旋轉與變色補齊缺口。若只有靠缺口一側的孩子為紅，先旋轉兄弟，把它轉成外側有紅孩子的情況，再旋轉父節點並變色。

例如黑色根 10 下面有兩個黑色葉節點 5 和 15。刪去 5 後，把 15 染紅，可使根的左右路徑再次擁有相同的黑節點數。缺口已經傳到根，修復結束，整棵樹的黑高少了一層。

## 效率與應用

旋轉和變色每次只操作附近幾個節點，即使修復一路傳到根，步數也由樹高 O(log n) 控制。經典的修復方式在一次插入中最多旋轉兩次，在一次刪除中最多旋轉三次。AVL 樹要求每個節點的左右子樹高度差最多為 1，限制更嚴格。兩者的查詢、插入、刪除都有對數時間界，實際開銷還受實現和資料分佈影響。

一個例子是 Java 的 `TreeMap`。它用紅黑樹按鍵組織對映，`containsKey`、`get`、`put`、`remove` 都有 O(log n) 時間保證。

## 參考資料

- 國內：[JavaGuide：紅黑樹詳解](https://javaguide.cn/cs-basics/data-structure/red-black-tree.html)：核對根和 NIL 的顏色、紅色不能相鄰及同一節點各路徑等黑高的約定。
- 國內：[OI Wiki：紅黑樹](https://oi-wiki.org/ds/rbtree/)：借鑑插入時先把折線轉直線，以及刪除時按實際取走節點的顏色決定是否修復。
- 國內：[美團技術團隊：紅黑樹深入剖析及 Java 實現](https://tech.meituan.com/2016/12/02/redblack-tree.html)：參考刪除修復的兄弟節點分類，解釋區域性缺口怎樣補齊或逐層向上處理。
- 國內：[Hello 演算法：AVL 樹](https://github.com/krahets/hello-algo/blob/main/docs/chapter_tree/avl_tree.md)：核對 AVL 樹約束的是左右子樹高度差，用來比較兩種平衡條件。
- 國外：[John Morris：Red-Black Trees](https://www.eecs.umich.edu/courses/eecs380/ALG/red_black.html)：參考黑高的計數約定、樹高上界，以及旋轉保持中序順序的依據。
- 國外：[Linux 核心文件：Red-black Trees](https://docs.kernel.org/core-api/rbtree.html)：核對插入和刪除修復最多分別需要兩次、三次旋轉的界限。
- 國外：[Oracle Java API：TreeMap](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/TreeMap.html)：核對 JDK 25 的紅黑樹實現與四個基本操作的對數時間保證。

---

## [Q-2961] 按螺旋順序遍歷矩陣。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2961
- **考點聚焦**：四邊界收縮與單行單列。維護上、下、左、右四個邊界，每輪依次遍歷上行、右列、下行和左列後收縮；每次檢查邊界，避免單行單列重複。

## 核心回答

我會用上、下、左、右四個邊界框住還沒訪問的矩形。約定從左上角開始，先向右，按順時針依次訪問上行、右列、下行、左列。每走完一條邊，就把對應邊界向裡移一格，下一條邊從新邊界開始，就不會重複角上的格子。邊界一旦交叉就沒有剩餘格子，所以最後只剩一行、一列或中心一格也能處理。

例如 `[[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]`，外圈按順時針依次取 `1, 2, 3, 4, 8, 12, 11, 10, 9, 5`。內圈只剩一行，再取 `6, 7`。

## Python 實現

輸入是每行等長的矩形。四個邊界都含端點。下面先生成訪問座標，再讀取矩陣。預設順時針，傳入 `clockwise=False` 可以從同一個左上角逆時針遍歷。

```python
def spiral_coordinates(rows: int, columns: int):
    top, bottom = 0, rows - 1
    left, right = 0, columns - 1

    while top <= bottom and left <= right:
        for column in range(left, right + 1):
            yield top, column
        top += 1
        if top > bottom:
            break

        for row in range(top, bottom + 1):
            yield row, right
        right -= 1
        if left > right:
            break

        for column in range(right, left - 1, -1):
            yield bottom, column
        bottom -= 1

        for row in range(bottom, top - 1, -1):
            yield row, left
        left += 1


def spiral_order(matrix: list[list[int]], *, clockwise: bool = True) -> list[int]:
    if not matrix or not matrix[0]:
        return []

    rows, columns = len(matrix), len(matrix[0])
    if clockwise:
        return [matrix[row][column] for row, column in spiral_coordinates(rows, columns)]
    return [matrix[column][row] for row, column in spiral_coordinates(columns, rows)]
```

每完成一條邊，剩餘未讀格子仍組成一個矩形。沿右列往下時，上邊已經移除，所以右上角只讀一次。隨後從新右邊界開始讀下邊，右下角也只取一次。只剩一行時，上邊取完就可以停。只剩一列時，先取上方格子，再沿右列取其餘格子後停止。如果處理下邊後已經沒有剩餘行，向上讀取左列的 `range` 自然為空。

## 怎樣改成逆時針？

從同一個左上角出發，逆時針的方向依次是下、右、上、左。把行和列對調，順時針座標的右、下、左、上就依次對映成下、右、上、左。因此實現只需要交換行列數生成座標，再用 `matrix[column][row]` 讀取原矩陣。例子中的逆時針結果是 `[1, 5, 9, 10, 11, 12, 8, 4, 3, 2, 6, 7]`。

設矩陣有 `m` 行、`n` 列，每格讀取一次，時間為 `O(mn)`。座標逐個生成，輔助空間為 `O(1)`，返回全部元素需要 `O(mn)` 空間。

## 參考資料

- 國內：[Doocs 開源社群：螺旋矩陣](https://leetcode.doocs.org/lc/54/)：用於核對矩形輸入、左上角起點及順時針訪問的四個方向。
- 國內：[程式碼隨想錄：螺旋矩陣](https://programmercarl.com/algo/other/0054-spiral-matrix.html)：用於核對沿四邊逐圈推進，以及每個角只分給一條邊的處理。
- 國內：[D瓜哥：螺旋矩陣](https://diguage.github.io/leetcode/0054-spiral-matrix.html)：用於核對外圈結束後轉入內圈，行或列的邊界一旦交叉就結束。
- 國內：[HGNULB：LeetCode 54 螺旋矩陣](https://hgnulb.github.io/blog/2026/76110162)：用於核對每走完一邊就更新對應邊界，以及單行、單列時仍須檢查有效範圍。
- 國外：[NeetCode：Spiral Matrix](https://neetcode.io/solutions/spiral-matrix)：用於核對行列數須獨立考慮，以及邊界收縮後避免重複訪問的條件。
- 國外：[Wolfram MathWorld：Transpose](https://mathworld.wolfram.com/Transpose.html)：用於核對轉置交換行、列與下標，從而複用同一套座標生成邏輯。

---

## [Q-0217] 二叉樹前序、中序、後序遍歷有什麼區別和應用場景？

- **難度**：基礎 ｜ **題型**：比較選型 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0217
- **考點聚焦**：訪問順序與子樹依賴。前序根左右適合複製， 中序左根右可取 BST 有序序列，後序左右根適合先運算元樹再彙總。

## 核心回答

三種都是深度優先遍歷，都先遞迴左子樹，再遞迴右子樹。區別是**何時處理當前節點**。前序先處理當前節點，適合把父節點的資訊往下傳。中序在左、右子樹之間處理，二叉搜尋樹據此按鍵輸出。後序等兩棵子樹都結束再處理，適合用子樹結果計算當前節點，如求表示式的值。

## 同一棵樹的三種順序

以根為 `5`、左孩子為 `3`、右孩子為 `8` 的樹為例。節點 `3` 還有一個右孩子 `4`。

| 遍歷 | 每棵子樹內的順序 | 示例輸出     | 為什麼用它                                                                 |
| ---- | ---------------- | ------------ | -------------------------------------------------------------------------- |
| 前序 | 根 → 左 → 右     | `5, 3, 4, 8` | 計算節點深度時，能先得到父節點深度，再給孩子傳入深度加一                   |
| 中序 | 左 → 根 → 右     | `3, 4, 5, 8` | 二叉搜尋樹的較小鍵在左子樹，較大鍵在右子樹，可以按鍵的升序輸出             |
| 後序 | 左 → 右 → 根     | `4, 3, 8, 5` | 求 `(2 + 3) × (9 - 5)` 時，可先算出兩個子表示式的 `5` 和 `4`，最後處理乘法 |

普通二叉樹沒有搜尋樹的鍵值約束，中序結果也就不保證有序。單獨記錄一份值序列通常也不能恢復樹形。例如根為 `A`，只有一個孩子 `B`，無論孩子在左還是在右，前序都輸出 `A, B`。

## Python 驗證

同一個遞迴過程，在三處記錄當前節點，可以並排得到三種結果。

```python
class Node:
    def __init__(self, value, left=None, right=None):
        self.value, self.left, self.right = value, left, right


def traversal_orders(root):
    preorder, inorder, postorder = [], [], []

    def visit(node):
        if node is None:
            return
        preorder.append(node.value)
        visit(node.left)
        inorder.append(node.value)
        visit(node.right)
        postorder.append(node.value)

    visit(root)
    return preorder, inorder, postorder


root = Node(5, Node(3, right=Node(4)), Node(8))
print(traversal_orders(root))  # ([5, 3, 4, 8], [3, 4, 5, 8], [4, 3, 8, 5])
```

設樹有 `n` 個節點，高度為 `h`。遞迴到每個節點時只做常量工作，時間是 `O(n)`。不計三份結果，遞迴呼叫棧佔 `O(h)`。返回的列表合計佔 `O(n)`。

## 參考資料

- 國內：[Krahets：Hello 演算法 · 二叉樹遍歷](https://github.com/krahets/hello-algo/blob/main/docs/chapter_tree/binary_tree_traversal.md)：用於核對同一遞迴路徑上的三個記錄時機，以及例子中應先完整處理左子樹。
- 國內：[OI Wiki：樹基礎](https://oi-wiki.org/graph/tree-basic/)：用於核對子樹遞迴的前序、中序、後序定義，以及向子節點傳遞深度的應用。
- 國內：[鄧俊輝：資料結構與演算法（Java 描述）](https://dsa.cs.tsinghua.edu.cn/~deng/ds/dsaj/dsaj.pdf#page=149)：用於核對中序記錄發生在兩次遞迴之間，以及它與二叉搜尋樹的關係。
- 國內：[程式碼隨想錄：二叉樹理論基礎篇](https://programmercarl.com/algo/binary-tree/binary-tree-basics.html)：用於核對三種遞迴遍歷都屬於 DFS，並且都要按左右孩子分別深入。
- 國外：[Cornell CS 2112：Trees and Binary Search Trees](https://www.cs.cornell.edu/courses/cs2112/2020fa/lectures/trees/)：用於核對中序有序依賴搜尋樹性質，以及後序中節點在全部後代之後處理。
- 國外：[Sercan Kulcu：Trees](https://sercankulcu.github.io/files/dsa_c/notes/Chapter_10_Trees_Lecture_Notes.html)：用於核對表示式樹求值先計算兩個運算元、再應用當前運算子的後序流程。

---

## [Q-15969] 分別用遞迴和非遞迴方式實現二叉樹中序遍歷。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-15969
- **考點聚焦**：左根右順序與顯式棧。說明遞迴呼叫與棧中待訪問節點的對應關係，處理空樹和不平衡樹並分析空間。

## 核心回答

中序遍歷的順序是左子樹、當前節點、右子樹。遞迴寫法遇到空節點就返回，否則先遞迴左子樹，再記錄當前值，最後遞迴右子樹。非遞迴寫法用顯式棧記住還沒輸出的祖先節點。一路向左時只入棧，走到空節點後才彈出棧頂並輸出，再轉到彈出節點的右子樹，從那裡繼續沿左分支入棧。

例如根節點為 `4`，左子節點為 `7`，右子節點為 `2`，而 `2` 的左子節點為 `5`。迭代時先把 `4`、`7` 入棧，輸出 `7` 和 `4`。進入右子樹，再把 `2`、`5` 入棧，先輸出 `5`，最後輸出 `2`。結果是 `[7, 4, 5, 2]`。

## Python 實現

```python
from __future__ import annotations


class TreeNode:
    def __init__(
        self, val: int, left: TreeNode | None = None, right: TreeNode | None = None
    ):
        self.val = val
        self.left = left
        self.right = right


def inorder_recursive(root: TreeNode | None) -> list[int]:
    result = []

    def visit(node: TreeNode | None) -> None:
        if node is None:
            return
        visit(node.left)
        result.append(node.val)
        visit(node.right)

    visit(root)
    return result


def inorder_iterative(root: TreeNode | None) -> list[int]:
    result = []
    stack = []
    current = root

    while current is not None or stack:
        while current is not None:
            stack.append(current)
            current = current.left

        current = stack.pop()
        result.append(current.val)
        current = current.right

    return result
```

## 為什麼棧頂可以輸出？

沿左分支下降時，棧裡的節點都還沒輸出。當 `current` 為空時，棧頂的左子樹已經遍歷完，或者本來就是空樹，因此下一步就該輸出這個節點。輸出後才進入右子樹，繼續這個過程。即使 `current` 為空，只要棧裡還有節點，就還需要回到祖先處繼續遍歷。

設節點數為 `n`，樹高為 `h`。兩種寫法都只輸出每個節點一次，迭代時每個節點各入棧和出棧一次，因此時間複雜度均為 `O(n)`。遞迴呼叫棧和顯式棧的輔助空間均為 `O(h)`，返回列表另佔 `O(n)`。空樹返回空列表，重複值按節點逐一保留。樹退化成鏈時，最壞輔助空間為 `O(n)`，顯式棧可以避開 Python 的遞迴深度限制。

中序描述的是訪問順序。輸出按鍵有序，是二叉搜尋樹能額外保證的性質。

## 參考資料

- 國內：[OI Wiki：樹基礎](https://oi-wiki.org/graph/tree-basic/)：用於核對中序遍歷的左、根、右順序和空子樹的遞迴終止條件。
- 國內：[程式碼隨想錄：二叉樹的迭代遍歷](https://programmercarl.com/algo/binary-tree/iterative-binary-tree-traversal.html)：用於核對沿左分支時只入棧、到空節點後出棧輸出並轉向右子樹的順序。
- 國內：[Doocs 開源社群：二叉樹的中序遍歷](https://leetcode.doocs.org/lc/94/)：用於核對空樹、單節點的返回值及迴圈同時檢查當前節點和棧的條件。
- 國內：[D瓜哥：二叉樹的中序遍歷](https://diguage.github.io/leetcode/0094-binary-tree-inorder-traversal.html)：用於核對遞迴共用一個結果列表，以及迭代實現如何在不改節點指標的情況下推進。
- 國外：[Cornell CS 2112：Trees and Binary Search Trees](https://www.cs.cornell.edu/courses/cs2112/2020fa/lectures/trees/)：用於核對搜尋樹輸出有序的前提，以及樹很深時顯式棧如何儲存回退路徑。
- 國外：[NeetCode：Binary Tree Inorder Traversal](https://neetcode.io/solutions/binary-tree-inorder-traversal)：用於核對顯式棧和輸出列表分別佔用空間，以及迭代返回列表的線性時間。

---

## [Q-6715] 求二叉樹的最大深度。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6715
- **考點聚焦**：子樹高度與遞迴返回。遞迴定義depth(node)=1+max(depth(left),depth(right))，空節點為0；每節點訪問一次，棧空間取決於樹高。

## 核心回答

我會用遞迴求左右子樹的最大深度，再取較大的那個加 1，把當前節點自己算進去。這裡按根到最遠葉子的路徑所經過的節點數來算。空樹深度是 0，只有根節點時深度是 1。一旦約定了空樹的返回值，只有一個孩子的節點也直接套這個遞推。

例如 `8` 的左孩子是 `3`，`3` 的右孩子是 `6`，而 `8` 的右孩子是葉子 `9`。左子樹深度為 2，右子樹深度為 1，整棵樹的最大深度是 3，對應路徑 `8 → 3 → 6`。若面試官改按邊數計，這條路徑經過 2 條邊。非空樹的這兩種計數總是相差 1。

## 遞迴實現

```python
from __future__ import annotations


class TreeNode:
    def __init__(
        self,
        val: int,
        left: TreeNode | None = None,
        right: TreeNode | None = None,
    ):
        self.val = val
        self.left = left
        self.right = right


def max_depth(root: TreeNode | None) -> int:
    if root is None:
        return 0

    left_depth = max_depth(root.left)
    right_depth = max_depth(root.right)
    return 1 + max(left_depth, right_depth)
```

從非葉節點出發的路徑，下一步只可能走進它實際存在的左子樹或右子樹。兩邊都求過後，較深一邊給出了從當前節點向下的最長路。葉子兩邊均返回 0，加 1 恰好只數自己。遞迴先求孩子，再彙總父節點，屬於後序計算。

## 樹很深時怎麼寫？

在 Python 裡，單鏈形狀的樹可能達到直譯器的遞迴深度上限。可以改用顯式棧，存入節點和它當前的深度。根的深度是 1，孩子在父節點的深度上加 1，遍歷中取最大值。

```python
def max_depth_iterative(root: TreeNode | None) -> int:
    if root is None:
        return 0

    deepest = 0
    stack = [(root, 1)]
    while stack:
        node, depth = stack.pop()
        deepest = max(deepest, depth)

        if node.right is not None:
            stack.append((node.right, depth + 1))
        if node.left is not None:
            stack.append((node.left, depth + 1))

    return deepest
```

兩種做法都只訪問每個節點一次，時間為 `O(n)`。設樹有 `h` 層，遞迴棧和這裡的顯式深度優先棧都以 `O(h)` 為上界。顯式棧處理單鏈時，只有一個待處理節點。也可以按層做廣度優先搜尋，每遍歷完一層加 1，佇列的空間是 `O(w)`，`w` 是最大層寬。

## 參考資料

- 國內：[Doocs 開源社群：二叉樹的最大深度](https://leetcode.doocs.org/lc/104/)：用於核對原題按路徑節點數計、空樹深度為零，以及左右子樹結果取大再加一。
- 國內：[程式碼隨想錄：二叉樹的最大深度](https://programmercarl.com/algo/binary-tree/0104-maximum-depth-of-binary-tree.html)：用於核對按層統計時處理完當前層再累加層數。
- 國內：[D瓜哥：二叉樹的最大深度](https://diguage.github.io/leetcode/0104-maximum-depth-of-binary-tree.html)：用於核對遞迴先得到兩棵子樹的返回值，再彙總到當前節點。
- 國內：[OI Wiki：樹基礎](https://oi-wiki.org/graph/tree-basic/)：用於核對根到節點的邊數定義，說明非空路徑按邊數與按節點數的換算。
- 國外：[NeetCode：Maximum Depth of Binary Tree](https://neetcode.io/solutions/maximum-depth-of-binary-tree)：用於核對顯式棧同時儲存節點和深度、子節點深度在父節點基礎上增加一層的做法。
- 國外：[Python 軟體基金會：sys.getrecursionlimit](https://docs.python.org/3.14/library/sys.html#sys.getrecursionlimit)：用於說明 Python 遞迴深度有上限，為什麼深樹可以改用顯式棧。

---

## [Q-0620] 求島嶼的最大面積。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0620
- **考點聚焦**：連通塊搜尋與面積統計。逐格掃描，未訪陸地觸發 DFS/BFS 並計連通塊面積，取最大；四方向擴充套件並及時標記防重複。

## 核心回答

把每個陸地格看成圖節點，上下左右相鄰的陸地之間連邊。掃描網格，遇到未訪問陸地就進行一次`DFS`，統計這個連通分量的格子數，維護最大值。每個格子至多入棧一次，總時間O(mn)，額外空間最壞O(mn)。

這裡按常見題意採用0/1矩形網格、四方向連通；對角線接觸不算同一島。下面用顯式棧實現`DFS`，保留原網格不變，並處理空網格。

## Python實現

```python
def max_area_of_island(grid: list[list[int]]) -> int:
    if not grid:
        return 0
    rows, cols = len(grid), len(grid[0])
    if any(len(row) != cols for row in grid):
        raise ValueError("grid必须为矩形")
    visited = set()
    best = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] != 1 or (r, c) in visited:
                continue
            stack = [(r, c)]
            visited.add((r, c))
            area = 0
            while stack:
                x, y = stack.pop()
                area += 1
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if (0 <= nx < rows and 0 <= ny < cols
                            and grid[nx][ny] == 1
                            and (nx, ny) not in visited):
                        visited.add((nx, ny))
                        stack.append((nx, ny))
            best = max(best, area)
    return best
```

## 為什麼不會漏計或重複

從一個陸地出發，每次只沿合法四方向擴充套件，所以訪問到的格子都屬於同一島；任何透過四方向路徑連通的陸地，都能沿該路徑逐步被發現，因此不會漏掉。格子在入棧時就加入`visited`，避免被不同鄰居重複壓入，出棧時恰好計數一次。

例如[[1,1,0],[0,1,0],[1,0,1]]中，左上角三個1相連，下面兩個1各自獨立，最大面積為3。即使右下角與中間格子對角相鄰，也不能併入。

## 常見邊界和追問

沒有陸地返回0；只有一個陸地返回1；全為陸地時返回mn。細長島嶼可能使遞迴`DFS`達到很深層數，顯式棧不依賴`Python`呼叫棧。

如果允許修改輸入，也可將發現的1改成0作為訪問標記，省去`visited`集合，但顯式棧最壞仍為O(mn)，不能因此稱總額外空間O(1)。`BFS`和並查集同樣可以求連通分量面積，單次靜態網格遍歷用`DFS`/`BFS`更直接；動態新增陸地時再考慮並查集。

## 參考資料

- 國內：[Doocs：島嶼的最大面積](https://leetcode.doocs.org/lc/695/)：借鑑四連通面積統計與 DFS 複雜度，說明正文中遍歷單個連通分量並維護最大面積的方法。
- 國內：[程式碼隨想錄：島嶼的最大面積](https://programmercarl.com/algo/graph/kamacoder-0100-maximum-island-area.html)：對照起點和鄰點的計數位置，避免同一陸地重複計數。
- 國內：[Hello 演算法：圖的遍歷](https://www.hello-algo.com/chapter_graph/graph_traversal/)：依據發現時標記 visited 的規則，說明正文中防止不同鄰居重複入棧和重複計數的原因。
- 國外：[LeetCode：Max Area of Island](https://leetcode.com/problems/max-area-of-island/description/)：依據只允許水平、豎直連通的題意，說明正文算例中對角線陸地不能併入同一島的原因。
- 國外：[Python Software Foundation：Data Structures](https://docs.python.org/3.13/tutorial/datastructures.html)：用列表append/pop實現顯式棧，規避Python遞迴深度限制。

---

## [Q-2263] 求二叉樹的最近公共祖先。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2263
- **考點聚焦**：子樹目標分佈與遞迴彙總。遞迴左右子樹，當前為目標則返回，左右都找到返回當前，僅一邊找到向上傳；目標存在約束先明確。

## 核心回答

**在普通二叉樹裡，從左右子樹向上彙總。** 先約定兩個目標節點都在樹中，節點算作自己的祖先。遞迴遇到空節點或目標節點就直接返回。否則分別查左右子樹。兩邊都返回節點，說明兩個目標分別在兩邊，當前節點就是最近公共祖先。只有一邊有結果時，把該結果繼續向上傳。

## 為什麼只要返回一個節點？

遞迴返回值反映當前子樹裡的情況。找不到任何目標時返回空，只有一個目標時返回它，兩個都在時返回這兩個目標在子樹裡的最近公共祖先。比較的是節點引用，所以節點值重複也能區分。

如果當前節點就是目標之一，另一個目標在它下面時，當前節點已經是答案。如果另一個目標在子樹外，返回當前節點會讓上層知道找到了一邊。兩邊都有結果時，沒有更深的節點能同時覆蓋左右兩邊，兩條分支在這裡匯合。

## Python 實現

```python
class TreeNode:
    def __init__(self, value, left=None, right=None):
        self.value = value
        self.left = left
        self.right = right


def lowest_common_ancestor(root, p, q):
    if root is None or root is p or root is q:
        return root

    left = lowest_common_ancestor(root.left, p, q)
    right = lowest_common_ancestor(root.right, p, q)

    if left is not None and right is not None:
        return root
    return left if left is not None else right


leaf = TreeNode(8)
left = TreeNode(6, left=leaf)
right = TreeNode(6)
root = TreeNode(9, left=left, right=right)

assert lowest_common_ancestor(root, leaf, right) is root
assert lowest_common_ancestor(root, left, leaf) is left
assert lowest_common_ancestor(root, leaf, leaf) is leaf
```

最壞時間 **O(n)**，其中 `n` 是節點數。遞迴棧佔 **O(h)**，其中 `h` 是樹高。樹退化成鏈時，棧深也會到 O(n)。

## 兩個常見追問

- **目標可能不存在。** 主實現找到單個目標也會一路返回。若題目要求缺任一目標就返回空，可以走完後序遍歷，同時彙總兩個獨立的存在標記，根節點確認兩者都存在後再返回答案。
- **不用遞迴。** 用棧遍歷並記錄每個節點的父節點。沿 `p` 的父鏈把經過的節點放入集合，再從 `q` 沿父鏈走，第一個命中集合的節點就是答案。總時間和輔助空間均為 O(n)。同一棵靜態樹需要回答大量查詢時，也可以把尤拉序列上的深度做成區間最小值查詢。

## 參考資料

- 國內：[程式碼隨想錄：236. 二叉樹的最近公共祖先](https://programmercarl.com/algo/binary-tree/0236-lowest-common-ancestor-of-a-binary-tree.html)：參考遞迴兩邊如何彙總，以及目標本身為祖先時提前返回的處理。
- 國內：[力扣：236. 二叉樹的最近公共祖先](https://leetcode.cn/problems/lowest-common-ancestor-of-a-binary-tree/)：核對兩個目標都存在、節點可做自身祖先的原題約定。
- 國內：[OI Wiki：最近公共祖先](https://oi-wiki.org/graph/lca/)：參考不同子樹與最深共同祖先的性質，以及沿父鏈向上的求法。
- 國內：[塵世棧幀：二叉樹的最近公共祖先](https://blog.zhoujun.dev/article/lc-236-lowest-common-ancestor-of-a-binary-tree/)：核對返回節點同時承擔目標與子樹答案兩種含義，以及父鏈交點的解釋。
- 國外：[UC San Diego CSE 101：Least Common Ancestor](https://cseweb.ucsd.edu/classes/sp09/cse101/ans309.pdf#page=4)：核對兩個目標分處不同子樹時，當前根是子樹內唯一共同祖先的論證。
- 國外：[CP-Algorithms：Lowest Common Ancestor](https://cp-algorithms.com/graph/lca.html)：參考尤拉序列中的深度最小值如何支援靜態樹上的多次查詢。

---

## [Q-0216] 翻轉二叉樹。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0216
- **考點聚焦**：遞迴邊界與左右子樹交換。空節點直接返回；交換當前節點的左右孩子，再分別翻轉兩棵子樹。

## 核心回答

從根出發，**把每個節點的左、右孩子互換，再處理兩棵子樹**。目標是得到整棵樹的映象，節點值和根節點本身都保留。允許原地修改時，只改指向孩子的引用。空樹直接返回空。

## Python 實現

```python
from collections import deque


class TreeNode:
    def __init__(self, val, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right


def invert_tree(root):
    if root is None:
        return None

    root.left, root.right = root.right, root.left
    invert_tree(root.left)
    invert_tree(root.right)
    return root


def invert_tree_bfs(root):
    if root is None:
        return None

    queue = deque([root])
    while queue:
        node = queue.popleft()
        node.left, node.right = node.right, node.left
        if node.left is not None:
            queue.append(node.left)
        if node.right is not None:
            queue.append(node.right)
    return root
```

如果根節點 1 的左孩子是 2，且 2 的右孩子是 3，翻轉後 2 成為 1 的右孩子，3 成為 2 的左孩子。只交換根節點的兩個孩子，會漏掉第二次交換。

## 為什麼正確？

空樹的映象仍為空。對非空樹，交換孩子後，原來的右子樹已來到左側，原來的左子樹已來到右側。遞迴分別把這兩棵子樹內部變為映象，當前樹也就變成了映象。也可以先翻轉兩棵子樹，再交換它們。關鍵是在改接引用時，仍能到達原來的兩棵子樹。

例如，先遞迴訪問 `node.left`，交換後再遞迴訪問新的 `node.right`，實際上兩次訪問的都是原來的左子樹。採用前序或後序，可以直接避免這個中序寫法的錯誤。

## 樹很深時怎麼處理？

兩種寫法都訪問每個節點一次，時間為 $O(n)$。遞迴的呼叫棧佔 $O(h)$，其中 $h$ 是樹高。單側鏈形的樹可能超過語言的遞迴深度限制。佇列寫法佔 $O(w)$，其中 $w$ 是最大層寬。單側樹的佇列裡至多一個節點，完美二叉樹的最寬一層則有約一半節點。

## 參考資料

- 國內：[程式碼隨想錄：226. 翻轉二叉樹](https://programmercarl.com/algo/binary-tree/0226-invert-binary-tree.html)：核對前序訪問與佇列迭代兩種寫法。
- 國內：[labuladong：二叉樹系列 1](https://github.com/labuladong/fucking-algorithm/blob/master/%E6%95%B0%E6%8D%AE%E7%BB%93%E6%9E%84%E7%B3%BB%E5%88%97/%E4%BA%8C%E5%8F%89%E6%A0%91%E7%B3%BB%E5%88%971.md)：參考逐節點修改與按子樹拆解兩種推導，解釋修改指標後仍須訪問兩個原孩子。
- 國內：[Doocs：LeetCode Wiki · 226. 翻轉二叉樹](https://leetcode.doocs.org/lc/226/)：核對先遞迴處理子樹再交換的等價寫法。
- 國內：[OI Wiki：樹基礎](https://oi-wiki.org/graph/tree-basic/)：用「二叉樹 DFS 遍歷」核對前序、中序和後序的訪問順序。
- 國外：[GeeksforGeeks：Invert Binary Tree](https://www.geeksforgeeks.org/dsa/write-an-efficient-c-function-to-convert-a-tree-into-its-mirror-tree/)：對照空孩子的處理，以及廣度優先遍歷只把非空孩子入隊。
- 國外：[Davide Spataro：Invert Binary Tree](https://davidespataro.dev/chapters/invert-binary-tree/)：參考最後的複雜度比較，區分遞迴的樹高和佇列的最大層寬。

---

## [Q-0461] 求有向圖的拓撲序。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0461
- **考點聚焦**：入度消除與有環判定。統計入度，零入度點入隊；出隊後刪其出邊並加入新零入度點，輸出不足頂點數說明有環。

## 核心回答

用`Kahn`演算法：建立鄰接表和每個頂點的入度，把入度為0的頂點加入佇列；每次取出一個頂點寫入結果，將其所有出邊對應後繼的入度減一，新變成0的後繼入隊。若最終輸出頂點數不足n，圖中存在環，沒有完整拓撲序。

時間O(V+E)，空間O(V+E)。拓撲序只要求每條u→v的邊中u出現在v之前，通常不唯一。

## 實現

約定頂點編號0到n-1，`edges`中的(u,v)表示u必須先於v。函式有環返回`None`，空圖返回空列表，避免兩種結果混淆。

```python
from collections import deque


def topological_order(n, edges):
    if n < 0:
        raise ValueError("n must be non-negative")
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for u, v in edges:
        if not (0 <= u < n and 0 <= v < n):
            raise ValueError("vertex out of range")
        graph[u].append(v)
        indegree[v] += 1
    ready = deque(i for i in range(n) if indegree[i] == 0)
    order = []
    while ready:
        u = ready.popleft()
        order.append(u)
        for v in graph[u]:
            indegree[v] -= 1
            if indegree[v] == 0:
                ready.append(v)
    return order if len(order) == n else None
```

重複邊在鄰接表與入度中都按相同次數處理，因此不會破壞結果；若業務認為重複依賴應去重，建圖時統一去重即可。

## 為什麼能判環

入度為0表示剩餘圖中沒有未滿足前置依賴，放入結果是安全的。`DAG`若還剩頂點，就必有至少一個入度為0的點；否則不斷沿前驅回溯，有限頂點中必重複，構成環。

若佇列耗盡仍有未輸出頂點，它們被環或依賴環的路徑阻塞。注意剩餘頂點不一定全在環上；要給出具體環，可再做`DFS`顏色標記或強連通分量分析。

例如邊0→1、0→2、1→3、2→3，初始只有0可選；移除0後1、2都可選，隨後才能輸出3，所以[0,1,2,3]與[0,2,1,3]均合法。孤立點也必須出現在完整結果中。

## 追問

**字典序最小怎麼辦？** 用最小堆替代普通佇列，每次取最小可選頂點，時間變為O(E+VlogV)。

**能直接作為並行排程嗎？** 同一時刻就緒的獨立任務可以並行，但應在前置任務真正成功後再釋放後繼；排序時模擬刪除與真實執行完成不是同一事件，失敗和取消還需單獨策略。

## 參考資料

- 國內：[Doocs：課程表II](https://github.com/doocs/leetcode/blob/main/solution/0200-0299/0210.Course%20Schedule%20II/README.md)：展示入度佇列如何逐步釋放後繼，並透過輸出節點數判斷是否存在環。
- 國內：[OI Wiki：拓撲排序](https://github.com/OI-wiki/OI-wiki/blob/master/docs/graph/topo.md)：依據 DAG 與前置依賴的定義，解釋正文中剩餘圖必有零入度頂點以及有環不能得到完整拓撲序的原因。
- 國內：[程式碼隨想錄 / Carl：拓撲排序精講](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/kamacoder/0117.软件构建.md)：解釋刪除頂點可用入度減一模擬，及合法順序可能不唯一。
- 國外：[LeetCode：Course Schedule II](https://leetcode.com/problems/course-schedule-ii/)：依據課程依賴與合法順序的判定，確定正文中 u→v 的建邊方向及允許任意合法結果的約定。
- 國外：[Python軟體基金會：graphlib](https://docs.python.org/3/library/graphlib.html)：依據任務真正完成後再釋放後繼的要求，說明正文中拓撲順序與實際並行排程的區別。

---

## [Q-12139] 求二叉樹的最大寬度，計入每層首末節點之間的空位。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-12139
- **考點聚焦**：層序位置與寬度計算。按完全二叉樹位置給節點編號，每層取首末編號差，並歸一化避免編號過大，處理空樹及稀疏層。

## 核心回答

**做層序遍歷，給真實節點帶上它在滿二叉樹中的位置。** 根編號為 0，編號為 `i` 的節點，左右孩子編號分別為 `2i+1`、`2i+2`。一層的寬度是隊尾編號減隊首編號再加 1，中間缺的節點不用入隊，它們的空位已經體現在編號差裡。遍歷時取各層寬度的最大值。

## Python 實現

```python
from collections import deque


class TreeNode:
    def __init__(self, left=None, right=None):
        self.left = left
        self.right = right


def max_tree_width(root: TreeNode | None) -> int:
    if root is None:
        return 0

    queue = deque([(root, 0)])
    best = 1
    while queue:
        first = queue[0][1]
        best = max(best, queue[-1][1] - first + 1)
        for _ in range(len(queue)):
            node, position = queue.popleft()
            offset = position - first
            if node.left is not None:
                queue.append((node.left, 2 * offset + 1))
            if node.right is not None:
                queue.append((node.right, 2 * offset + 2))

    return best
```

設根的左孩子只有左孩子，根的右孩子只有右孩子。第三層的兩個節點對應編號 3 和 6，之間空著 4 和 5，所以這一層的寬度為 4。若只沿一邊形成單鏈，每層只含一個端點，寬度一直是 1。

每層的節點按從左到右入隊，隊首和隊尾就是兩個端點。同層編號都減去相同的首編號，差值不變，算下一層時所有孩子編號也只整體平移。這樣可以避免鏈很深、寬度卻很小的樹積累巨大編號。若當前層本身跨度很大，定寬語言仍須用能容納下一層編號的型別，或明確題給的範圍約束。

按常規編號運算視為常數時間，每個真實節點入隊和出隊一次，時間 O(n)。佇列同時至多裝相鄰兩層的部分節點，因此額外空間 O(w)，其中 `w` 是最寬層實際含有的節點數。

## 參考資料

- 國內：[Doocs · 二叉樹最大寬度](https://leetcode.doocs.org/lc/662/)：核對層寬定義與滿二叉樹編號。
- 國內：[力扣 · 完全二叉樹的性質解決溢位問題](https://leetcode.cn/problems/maximum-width-of-binary-tree/solutions/3059087/wan-quan-er-cha-shu-de-xing-zhi-jie-jue-cy7k0/)：參考每層基準和位置差不變的推導。
- 國內：[技術棧 · 佇列與寬搜](https://jishuzhan.net/article/2096466148594995201)：對照相對下標計算下一層，避免混用原始編號。
- 國內：[halfrost · LeetCode Cookbook：662](https://www.cxyhub.com/wp-content/uploads/2021/09/cookbook-LeetCode-14M.pdf#page=650)：核對含空位的示例與層序遍歷思路。
- 國外：[WalkCCC · Maximum Width of Binary Tree](https://walkccc.me/LeetCode/problems/662/)：交叉檢查程式碼中的基準平移和佇列端點。
- 國外：[SolveLogs · Maximum Width of Binary Tree](https://solvelogs.com/problems/maximum-width-of-binary-tree/)：對照堆式編號編碼每層的實際跨度。

