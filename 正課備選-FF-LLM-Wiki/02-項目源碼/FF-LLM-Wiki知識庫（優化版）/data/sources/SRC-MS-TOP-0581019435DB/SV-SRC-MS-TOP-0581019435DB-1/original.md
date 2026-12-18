---
title: "演算法與程式設計題｜陣列、字串與雜湊"
category: "coding"
topic: "陣列、字串與雜湊"
questionCount: 23
source: "https://github.com/didilili/mianstack"
---

# 演算法與程式設計題｜陣列、字串與雜湊

本原件完整彙整面棧 MianStack「**演算法與程式設計題 → 陣列、字串與雜湊**」專題下全部 **23 篇已作答精華題解**（繁體中文版）。

---

## [Q-0043] 用給定集合中的數字組成小於 n 的最大數，數字可以重複使用。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0043
- **考點聚焦**：嚴格上界與數位回退。從高位選可用數字；完整結果等於 n 或後續無解時，回退到能改選更小數字的位置，餘位填最大數字；必要時縮短位數，數字可重複使用並處理前導零。

## 核心回答

按題目示例，集合中的每個元素都是一位十進位制數字，**允許重複使用，結果必須嚴格小於 n**。例如 `n=23121`、`A={2,4,9}`，答案是 `22999`，不能按“每個數字最多使用一次”的排列題處理。

可以從高位構造：儘量保留與上界相同的字首；某位選得更小時，後面全部填集合中的最大數字；如果當前位沒有合法選擇，就向左回退，把最近一個能減小的位置減小，再把字尾填滿。等長無解時，考慮少一位的最大數。

下面約定 `n` 是非負整數，結果不允許前導零；只有集合含 `0` 且 `0 < n` 時，才允許單獨返回 `0`。無解返回 `None`。如果題目只接受正整數，將返回值 `0` 視為無解即可。

## 關鍵思路：先處理嚴格小於，再維護字首

對整數，把“小於 n”轉成“不超過 n−1”，可以統一處理答案剛好等於上界的情況。例如 `n=222`、`A={2}`，不能返回 `222`，而應返回 `22`。

令新的上界為 `upper=n−1`，從左到右逐位構造：

1. 如果能選與當前上界數位相等的數字，先選相等，繼續保持字首約束。
2. 如果只能選更小的數字，選其中最大的。此時整個數已經小於上界，剩下各位全部填集合中的最大數字，不再受上界字尾限制。
3. 如果這一位沒有合法數字，保留當前已選字首並向左回退。在最近一個可減小的位置，換成集合中嚴格小於原數字的最大值，再把它右側全部填最大數字。
4. 如果整個字首都不能減小，等長無解。集合存在非零數字時，用最大數字重複組成少一位的數；否則只可能有單獨的 `0`，或無解。

多位數首位不能選 `0`，但後面的 `0` 可以正常使用。選過一個數字後也不從集合中刪除，因此始終允許重複取用。

## Python 實現

`bisect_right(...)-1` 查詢不超過當前數位的最大數字，`bisect_left(...)-1` 查詢嚴格更小的最大數字。實現使用迭代和字首列表，不依賴遞迴深度。

```python
from bisect import bisect_left, bisect_right


def max_below(n: int, allowed) -> int | None:
    if type(n) is not int or n < 0:
        raise ValueError("n must be a nonnegative integer")
    raw = list(allowed)
    if any(type(d) is not int or not 0 <= d <= 9 for d in raw):
        raise ValueError("allowed must contain decimal digits")
    digits = sorted(set(raw))
    if n == 0 or not digits:
        return None

    upper = str(n - 1)
    length = len(upper)
    largest = str(digits[-1])
    prefix = []

    for i, char in enumerate(upper):
        limit = int(char)
        j = bisect_right(digits, limit) - 1
        if j < 0 or (i == 0 and length > 1 and digits[j] == 0):
            break
        digit = digits[j]
        prefix.append(str(digit))
        if digit < limit:
            return int("".join(prefix) + largest * (length - i - 1))
    else:
        return int("".join(prefix))

    while prefix:
        i = len(prefix) - 1
        old = int(prefix.pop())
        j = bisect_left(digits, old) - 1
        if j >= 0 and not (i == 0 and length > 1 and digits[j] == 0):
            result = "".join(prefix) + str(digits[j])
            return int(result + largest * (length - i - 1))

    if length > 1 and digits[-1] != 0:
        return int(largest * (length - 1))
    return 0 if 0 in digits else None


assert max_below(23121, [2, 4, 9]) == 22999
assert max_below(24132, [2, 4, 9]) == 22999
assert max_below(222, [2]) == 22
assert max_below(1000, [0, 1]) == 111
assert max_below(1, [0]) == 0
assert max_below(8, [9]) is None
assert max_below(0, [0]) is None
assert max_below(100, []) is None
```

程式碼中的 `for ... else` 表示所有數位都成功走完，沒有因為無候選而 `break`。此時構造結果恰好等於 `n−1`，符合嚴格小於 `n` 的要求。

## 為什麼回退後可以直接填最大數字

沒有前導零的等長十進位制數，其大小由第一個不同的數位決定。更高位的差異，後面所有數位都無法彌補。

所以，保持更長的相同字首優於更早減小；不得不減小時，應優先在最靠右的可行位置減小，並選擇該位置能用的最大較小數字。這個位置一旦減小，字尾就可以全部取最大數字。題目允許重複取數，且沒有相鄰關係、數位和等額外限制，因此這樣的字尾一定合法。

若等長無解，任何合法的少一位正數都小於上界，而少一位的最大數又大於所有更短的正數，所以不必列舉全部短長度。

例如 `n=24132`，上界為 `24131`。先保留 `24`，第三位 `1` 沒有可用數字；退回字首的第二位，把 `4` 改成 `2`，於是得到 `22`，字尾全填 `9`，答案為 `22999`。

## 複雜度

設輸入數字列表長度為 `m`，去重後有 `d` 個數字，`L` 為上界位數。忽略任意精度整數與十進位制字串轉換的成本，預處理與數位構造共需 O(m + d log d + L log(d+1)) 時間，額外空間 O(m + d + L)。每個字首位置最多前進、回退各一次，不會列舉所有數字組合。十進位制中 `d≤10`，數位構造部分可以視為 O(L)。

## 常見追問

**為什麼不能當前位放不下，就直接填最大數字？**

如果字首仍與上界相等，這樣可能超過上界；必須先找到一個能變小的位置。例如 `24131` 的字首已是 `24`，第三位不能放 `2` 或 `9`，需要先退回第二位。

**集合含 0 時有什麼變化？**

多位數的首位不能是零，其他位置可以。全是零的集合只能組成數值 `0`，不能用 `000` 冒充一個三位數。無解也不能無條件返回 `0`，因為 `0` 可能根本不在集合裡。

**如果數字不能重複，或還要求相鄰數位不同呢？**

那就不能再直接用最大數字填滿字尾。需要增加已使用數字、上一位等狀態，判斷字尾是否存在合法完成方式；可以採用帶上界約束的回溯或數位 `DP`，再按從大到小的順序恢復最大解。這是另一組約束，不能直接沿用當前演算法的正確性證明。

## 參考資料

- 國內：[za0429：位元組面試題，小於 n 的最大數](https://leetcode.cn/discuss/post/FbTasB/)：借用原帖 23121 與 {2,4,9} 的同題示例和高位優先搜尋思路，確定正文的可重複取數題意；嚴格比較、短位數和零按本文輸入約定處理。
- 國內：[OI Wiki：數位 DP](https://github.com/OI-wiki/OI-wiki/blob/8653a657421f64d7e6031159d80b109b92cbff4e/docs/dp/number.md)：依據貼上界、脫離上界與前導零狀態的區分，解釋正文中保留相等字首及字尾直接填最大值的構造。
- 國內：[Hello 演算法：回溯演算法](https://www.hello-algo.com/chapter_backtracking/backtracking_algorithm/)：參考撤銷選擇與約束剪枝，說明正文中回退字首的必要性，以及可重複取數、字尾無額外約束時能夠直接填滿的原因。
- 國外：[Python 3.14：bisect](https://docs.python.org/3.14/library/bisect.html)：依據左右插入點和 find_lt、find_le 的比較契約，說明正文中兩個前驅查詢分別採用 bisect_left 與 bisect_right 的原因。
- 國外：[USACO Guide：Digit DP](https://usaco.guide/gold/digit-dp)：借鑑數位位置、under 與 started 狀態，說明正文中字首約束，以及增加數位條件後需要擴充套件為數位 DP 的原因。

---

## [Q-0690] 求陣列中和為零的不重複三元組。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0690
- **考點聚焦**：排序雙指標與數值去重。排序後固定首數，左右指標按和大小移動，跳過重複首數及指標值；用不同下標組成不重複數值三元組。

## 核心回答

先排序，再固定第一個數，用左右雙指標在其右側尋找另外兩個數，時間複雜度為 O(n²)。**去重的是三元組的數值組合，不是禁止三元組中出現相同數值**；例如 `[-1, -1, 2]` 合法，但必須來自三個不同位置。

排序後，固定 `a[i]`，令 `left = i + 1`、`right = n - 1`。三數之和小於 0 就右移左指標，大於 0 就左移右指標，等於 0 則收錄並跳過左右重複值。外層也要跳過已經作為首元素處理過的值。

下面返回數值三元組，並透過排序副本保留原陣列。除結果外的額外空間為 O(n)，不能把整個 `Python` 實現說成 O(1) 空間。

## Python 實現

```python
def three_sum(nums: list[int]) -> list[list[int]]:
    a = sorted(nums)
    result = []

    for i in range(len(a) - 2):
        if i > 0 and a[i] == a[i - 1]:
            continue
        if a[i] > 0:
            break

        left, right = i + 1, len(a) - 1
        while left < right:
            total = a[i] + a[left] + a[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                result.append([a[i], a[left], a[right]])
                left += 1
                right -= 1
                while left < right and a[left] == a[left - 1]:
                    left += 1
                while left < right and a[right] == a[right + 1]:
                    right -= 1

    return result
```

例如輸入 `[-1, 0, 1, 2, -1, -4]`，返回 `[[-1, -1, 2], [-1, 0, 1]]`。結果中的每組按升序排列；題目通常不要求各組的返回順序。

## 為什麼移動指標不會漏解？

固定首元素後，只需在有序區間內尋找和為 `-a[i]` 的一對數。

若當前三數和小於 0，當前左值搭配區間內最大的右值都不夠，換成更小的右值也不會得到 0。因此可以排除當前左值，將 `left` 右移。三數和大於 0 時對稱：當前右值即便搭配區間內最小的左值也過大，可以將 `right` 左移。

找到一組後，固定首元素和左值就已經決定了所需的右值。再次使用相同左值或右值只能得到重複組合，跳過它們不會漏掉新的數值組合。指標不斷收縮，每個首元素對應的掃描都是線性的。

`i < left < right` 還保證三個位置互不相同。排序會改變位置順序，但不會讓同一個元素被使用兩次。

## 去重為什麼要分兩層？

**第一層，跳過已經處理過的首元素。**判斷的是 `a[i] == a[i - 1]`。例如 `[-1, -1, 2]`，第一次固定 -1 時仍可在右側使用第二個 -1；下一次再固定相同首值才跳過。若一開始就因為當前值等於下一個而跳過，會漏掉這組答案。

**第二層，找到答案後跳過相同左右值。**例如 `[0, 0, 0, 0]`，應得到一組 `[0, 0, 0]`。先記錄答案，再收縮並跳過重複值，不會把有效的三個 0 提前全部刪掉。

去重不是先對整個陣列做集合轉換。這樣會丟失重複次數，讓 `[-1, -1, 2]`、`[0, 0, 0]` 等答案無法構成。

## 複雜度和容易遺漏的邊界

排序需要 O(n log n) 時間。外層最多 O(n) 次，每次雙指標只向中間移動，總計 O(n)，所以整體為 O(n²)。內層雖然有跳過重複值的迴圈，指標仍只沿一個方向移動，不會多出一層 O(n)。

這份實現用 `sorted` 建立長度為 n 的新列表，因而額外空間為 O(n)，再加返回結果的 O(k) 空間，k 是答案數量。雙指標本身只用常數空間；即使改成 `nums.sort()`，仍應按具體排序實現考慮輔助空間。

可優先檢查：

- 少於三個元素：返回空列表，程式碼也能處理。
- `[0, 0, 0, 0]`：只返回一組 `[0, 0, 0]`。
- `[-1, -1, 2]`：允許重複值，不能提前刪重。
- `[-2, 0, 0, 2, 2]`：只返回一組 `[-2, 0, 2]`。
- 全正數、全負數或沒有合適組合：返回空列表。

`a[i] > 0` 才能直接結束，因為它右側的數不會更小；不能寫成 `a[i] >= 0`，否則會漏掉三個 0。若使用有固定整數寬度的語言，還應根據輸入範圍決定求和是否需要更寬型別。

## 常見追問

**如果要求返回原陣列下標呢？**

需要在排序時保留原下標，或設計帶索引的雜湊方案，並重新說明去重要求：數值組合去重與列舉不同下標組合不是同一個目標。不能把排序後的下標直接當作原下標。

**能否固定一個數，再用雜湊找另外兩個？**

可以做到期望 O(n²)，但要另外處理不同位置、重複次數和組合去重。排序雙指標能把單調移動與去重結合起來，因此這道題更容易解釋和實現；不能據此斷言雜湊方法一定更慢。

## 參考資料

- 國內：[Doocs：15. 三數之和](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0015.3Sum/README.md)：借鑑固定首元素、雙指標分支與命中後跳重的過程，說明正文中三數和的指標移動規則。
- 國內：[程式碼隨想錄：三數之和](https://programmercarl.com/algo/hash-table/0015-3sum.html)：重點討論首元素與左右值的去重時機，並用重複負數、多個 0 說明“組合不重複”和“元素值可重複”的差別。
- 國內：[labuladong：一個方法團滅 nSum 問題](https://labuladong.online/zh/algo/practice-in-action/nsum/)：參考排序 twoSum 的左右逼近，解釋正文中固定一個數後如何轉為右側目標數對，以及單調移動為何不漏解。
- 國外：[LeetCode：3Sum](https://leetcode.com/problems/3sum/description/)：依據三個下標互異和數值組合不重複的要求，確定正文中返回形式及允許使用重複值的題意。
- 國外：[Python 官方文件：Sorting Techniques](https://docs.python.org/3/howto/sorting.html)：依據 sorted 建立副本與 list.sort 原地修改的差異，說明正文實現保留輸入且副本空間為 O(n) 的原因。

---

## [Q-0154] 求最長迴文子串。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0154
- **考點聚焦**：迴文中心與雙向擴充套件。列舉字元中心與字元間中心，向兩邊擴充套件到不等或越界，記錄最長區間；時間 O(n²)、額外空間 O(1)。

## 核心回答

可以用**中心擴充套件法**：迴文子串關於中心對稱，列舉每個字元作為奇數長度迴文的中心，再列舉相鄰字元之間的位置作為偶數長度迴文的中心。每次從中心向兩邊比較，相等就繼續擴充套件，遇到不相等或越界時停止，並記錄最長區間。

這樣不會漏掉奇數或偶數迴文。最壞有 O(n) 箇中心，每個中心擴充套件 O(n) 次，因此時間為 O(n²)；只記錄下標和長度，額外工作空間為 O(1)，最終返回字串所需空間另計。

例如 `babad` 可以返回 `bab` 或 `aba`；`cbbd` 應返回 `bb`，只檢查單字元中心會漏掉這種偶數長度答案。題目要求連續子串，不能透過跳過中間字元拼出迴文子序列。

## Python 實現

```python
def longest_palindrome(s: str) -> str:
    n = len(s)
    best_start = 0
    best_length = 0

    def expand(left: int, right: int) -> tuple[int, int]:
        while left >= 0 and right < n and s[left] == s[right]:
            left -= 1
            right += 1
        return left + 1, right - left - 1

    for center in range(n):
        for left, right in ((center, center), (center, center + 1)):
            start, length = expand(left, right)
            if length > best_length:
                best_start = start
                best_length = length

    return s[best_start : best_start + best_length]
```

`expand` 返回起點和長度，比較過程中不構造子串；最後只切片一次。這裡空字串返回空串，同長答案保留先找到的一個。

## 擴充套件停止後，區間為什麼這樣算

以 `cbbd` 中間的兩個 b 為例，初始左右下標為 1、2。兩邊相等，擴充套件到 0、3 時遇到 c 與 d 不相等，停止。

停止時左右指標已經位於有效迴文區間外面，所以有效區間是閉區間 `[left + 1, right - 1]`，長度為 `right - left - 1`。對應本例起點 1、長度 2，正好取得 `bb`。停止原因如果是越界，也使用同一套計算。

任意非空迴文都有一個字元中心或一個字元間隙中心。演算法列舉這些中心，並對每個中心一直擴充套件到不能再擴充套件；因此最長迴文對應的中心一定被處理，最終取最大長度就能得到答案。

## 為什麼最壞是平方時間

像全部字元都相同的字串，許多中心都能擴充套件很遠，總比較次數達到 O(n²)。只看外面的一層迴圈，會漏掉內部擴充套件的成本。

程式碼沒有儲存每個中心的結果，也沒有在迴圈中複製長子串，因此額外工作空間為 O(1)。`Python` 最後返回長度為 L 的切片，通常還需要 O(L) 的結果空間和複製時間；這不改變整體 O(n²) 的最壞時間上界。

## 動態規劃與 Manacher 怎樣比較

動態規劃可以令 `dp[left][right]` 表示區間是否迴文：兩端相等，並且內部區間是迴文時，當前區間才成立；長度為 1 或 2 的區間單獨處理邊界。按短區間到長區間計算，或者讓左端從大到小遍歷，保證內部狀態已經求出。常規二維表時間和空間均為 O(n²)。

中心擴充套件利用了迴文的結構，通常更容易寫成少量工作變數。若進一步要求線性時間，可用 `Manacher`：維護已經找到的最右迴文邊界，利用對稱中心的半徑跳過已知匹配，再只比較尚未知的部分。它達到 O(n) 時間，通常需要 O(n) 半徑陣列，邊界和奇偶定義也更復雜。

普通滑動視窗的單向收縮規則不適合直接套在本題上：一個區間不是迴文，不代表加入更多字元後仍不可能變為迴文，不能隨意丟掉候選起點。

## 邊界樣例

```python
assert longest_palindrome("") == ""
assert longest_palindrome("a") == "a"
assert longest_palindrome("ac") == "a"
assert longest_palindrome("cbbd") == "bb"
assert longest_palindrome("babad") == "bab"
assert longest_palindrome("aaaa") == "aaaa"
assert longest_palindrome("上海海上") == "上海海上"
assert longest_palindrome("🙂a🙂") == "🙂a🙂"
```

實現按 `Python` 的 `Unicode` 碼點比較，區分大小寫，空格和標點也參與匹配。若題目要求忽略這些字元，或按組合字形判斷，需要先約定轉換與分割規則；轉換後還要保留位置對映，才能返回原字串中的正確區間。

## 參考資料

- 國內：[labuladong：雙指標技巧中的迴文串判斷](https://labuladong.online/zh/algo/essential-technique/array-two-pointers-summary/)：迴文部分說明從中心向兩側擴充套件的思路，以及為什麼單字元中心和相鄰雙字元中心都必須列舉。
- 國內：[Doocs LeetCode Wiki：最長迴文子串](https://leetcode.doocs.org/lc/5/)：參考動態規劃與中心擴充套件兩種解法，說明正文中區間依賴、邊界和平方時間空間的比較。
- 國內：[JavaGuide：動態規劃](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/algorithms/dynamic-programming.md)：依據狀態定義與遍歷次序，解釋正文中迴文區間依賴內部區間及不能混用子序列狀態的原因。
- 國外：[CP-Algorithms：Manacher's Algorithm](https://cp-algorithms.com/string/manacher.html)：借鑑樸素擴充套件與映象半徑複用，解釋正文中中心擴充套件的平方時間和 Manacher 跳過重複比較的線性機制。
- 國外：[Python：Unicode HOWTO](https://docs.python.org/3/howto/unicode.html)：依據碼點和等價字元表示的區分，說明正文中 Unicode 比較單位與額外規範化的適用條件。

---

## [Q-2629] 合併有序陣列。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2629
- **考點聚焦**：有序雙指標與尾段處理。雙指標比較兩個陣列當前元素，把較小者寫入結果，某一陣列耗盡後追加另一尾部；若原地合併可從後向前寫避免覆蓋。

## 核心回答

**利用兩個陣列已經有序的條件，用雙指標逐個確定下一項，時間為 O(m+n)。** 允許返回新陣列時，從兩邊開頭比較，把較小者追加到結果；一邊用完，再接上另一邊剩餘部分。

如果要求寫回第一個陣列，且其尾部已預留足夠空間，就從後往前比較有效區間的末尾，把較大者寫到結果末尾。這樣不會覆蓋尚未讀取的輸入，額外空間可以降到 O(1)。

## 返回新陣列：通用的雙指標合併

設輸入按非遞減順序排列，保留重複元素，不修改輸入。下面用 `Python` 實現：

```python
def merge_sorted(a: list[int], b: list[int]) -> list[int]:
    i = j = 0
    result = []
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:
            result.append(a[i])
            i += 1
        else:
            result.append(b[j])
            j += 1

    while i < len(a):
        result.append(a[i])
        i += 1
    while j < len(b):
        result.append(b[j])
        j += 1
    return result
```

例如 `[1,3,5]` 和 `[2,3,6]` 合併為 `[1,2,3,3,5,6]`，兩個 `3` 都保留。相等時先取 `a`，還能保持相等元素在各輸入內的次序，以及 `a` 中相等項先於 `b` 中相等項。

每輪開始時，結果包含全部已處理元素且保持有序。剩餘元素的最小值一定在兩個未處理部分的開頭，因此選其中較小者，就得到全體剩餘元素的最小值。一邊耗盡後，另一邊本來有序，可以直接接上。

兩個指標各自只走一遍，總時間 O(m+n)；結果佔 O(m+n) 空間，除輸出外只用常數個變數。空陣列、負數和重複值都適用。

## 尾部預留空間：倒序原地合併

常見的另一種約定是：`nums1` 長度為 `m+n`，前 `m` 項有效；`nums2` 長度為 `n`，全部有效；結果寫回 `nums1`。

**有效長度由 `m` 決定，不能靠是否為零識別。** 零也可以是真實資料，尾部佔位值不參與比較。

```python
def merge_inplace(
    nums1: list[int], m: int, nums2: list[int], n: int
) -> None:
    i, j, write = m - 1, n - 1, m + n - 1
    while j >= 0:
        if i >= 0 and nums1[i] > nums2[j]:
            nums1[write] = nums1[i]
            i -= 1
        else:
            nums1[write] = nums2[j]
            j -= 1
        write -= 1
```

以 `nums1=[1,3,5,0,0,0]`、`m=3`、`nums2=[2,3,6]` 為例，先把 `6` 放在末尾，再比較 `5` 和 `3`。每次確定的是剩餘元素中的最大值，已寫好的字尾就是最終結果的字尾。

只要 `nums2` 還沒用完，就有 `write=i+j+1>i`，寫入位置在 `nums1` 未處理字首右側，所以不會踩掉待比較的資料。`nums1` 先耗盡時繼續複製 `nums2`；`nums2` 先耗盡時，`nums1` 剩餘字首已經正確，可以結束。

該版本時間 O(m+n)、額外空間 O(1)，依賴尾部預留空間，不能直接套到兩個均無空位且要求寫入其中一個定長陣列的情況。

## 為什麼不逐項插入或重新排序

逐個插入並反覆定位、搬移字尾，可能造成二次量級的工作；具體成本取決於實現和資料分佈。合併後呼叫排序也能得到正確結果，自適應排序可能利用已有的有序段，因此不能一概斷言這裡一定付出 O((m+n)log(m+n)) 時間。手寫題可以直接說明雙指標如何利用有序條件保證線性合併，無需依賴某個排序實現。

如果是多個有序資料流，可維護各流當前候選，用最小堆做多路歸併。`Python` 的 `heapq.merge()` 返回惰性迭代器，要求輸入流本來就有序。兩個陣列的手寫題，用雙指標更直接。

現成介面也有儲存約定。例如 `C++` 的 `std::merge` 要求輸出不與輸入重疊，不能把“庫函式能合併”理解為支援上述尾部原地寫回。

## 參考資料

- 國內：[Hello 演算法：歸併排序](https://www.hello-algo.com/chapter_sorting/merge_sort/)：借鑑合併有序子序列的思路，說明為什麼只需比較未處理部分的首元素；本文只做一次合併，不包含遞迴排序。
- 國內：[Hello 演算法：陣列](https://www.hello-algo.com/chapter_array_and_linkedlist/array/)：根據陣列中間插入需移動字尾的機制，解釋逐項插入的成本，以及有效長度與預留空間的區別。
- 國內：[Doocs：合併兩個有序陣列](https://leetcode.doocs.org/lc/88/)：核對前 `m` 項有效、尾部預留空間的條件，以及倒序寫入和第二段耗盡時結束的實現。
- 國內：[阿Q技術站：合併兩個有序陣列](https://www.aqjszz.com/algorithm/interview-100/two-pointers/merge-sorted-arrays.html)：對照三指標移動過程，解釋先放較大值和補齊第二個陣列剩餘元素的原因。
- 國外：[C++ 工作草案：Merge](https://eel.is/c++draft/alg.merge)：核對有序輸入、穩定性和線性比較次數，區分 `std::merge` 的輸出不重疊約定與本文的定製原地演算法。
- 國外：[Python：heapq.merge](https://docs.python.org/3/library/heapq.html#heapq.merge)：用於說明有序流可以惰性歸併，以及歸併要求各輸入已經有序。

---

## [Q-0091] 求最長無重複字元子串的長度。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0091
- **考點聚焦**：滑動視窗與重複位置更新。滑窗記錄字元最近位置，重複落在視窗內就將左端移到其後一位，左端只前進並更新最大長度。

## 核心回答

用**滑動視窗加字元最近出現位置表**，維護一個沒有重複字元的連續區間。右端逐個加入字元；如果這個字元上一次出現在當前視窗內，就把左端移到上次位置之後，再更新最大長度。

關鍵是左端只能前進：`left = max(left, 上次位置 + 1)`。這樣既能去掉當前重複，又不會因為遇到視窗外的舊字元而退回。雜湊表操作按平均常數時間計算，整體時間為 O(n)，額外空間為 O(min(n, 字符集大小))。

題目求的是連續的子串長度。例如 `pwwkew` 的答案為 3，`wke` 連續且無重複；`pwke` 雖然無重複，卻不是連續子串。

## Python 實現

```python
def length_of_longest_substring(s: str) -> int:
    last_seen = {}
    left = 0
    best = 0

    for right, char in enumerate(s):
        left = max(left, last_seen.get(char, -1) + 1)
        last_seen[char] = right
        best = max(best, right - left + 1)

    return best
```

`last_seen` 記錄字元在已經掃描部分中最近一次出現的位置，不只記錄當前視窗；因此移動左端時需要取 `max`。沒有出現過的字元使用 -1，得到的候選左端是 0。

這裡按 `Python` 字串的 `Unicode` 碼點處理，字典不限定為 128 個 `ASCII` 字元。輸入是 `str`；若輸入為位元組流，應先按正確編碼解碼。

## 為什麼遇到重複時這樣移動

處理 `right` 前，當前視窗內的字元互不重複。新字元若上次位於 `previous`，有兩種情況：

- `previous < left`：舊字元已在視窗外，不影響當前視窗，左端保持原位。
- `previous >= left`：要排除舊字元，新的合法視窗必須從 `previous + 1` 或更靠右開始；取恰好這個位置，可以保留儘量長的合法區間。

因此每處理一個右端，都得到以它結尾的最長無重複視窗；遍歷所有右端並取最大值，就覆蓋了全域性最優答案。

`abba` 能檢查左端回退這個常見錯誤：讀到第二個 b 時，左端移動到下標 2；最後讀到 a，它上次在下標 0，已經在視窗外，所以左端仍應為 2。若直接賦值為 1，就會把 `bba` 錯算成合法視窗。

## 複雜度和實現細節

右端恰好掃描 n 次，每步只做字典讀寫和常數次比較，不會重新掃描整個視窗，因此在雜湊操作平均 O(1) 的條件下，時間為 O(n)。字典最多儲存輸入中出現過的不同字元，空間為 O(min(n, 字符集大小))。

另一種寫法是維護視窗內字元計數，重複時用 `while` 逐個移出左端字元；兩個指標都只前進，總移動次數仍為 O(n)。若在每一步切片並重新構造集合檢查整段視窗，就會增加掃描和複製成本，不能再直接沿用這個複雜度。

## 邊界樣例

```python
assert length_of_longest_substring("") == 0
assert length_of_longest_substring("a") == 1
assert length_of_longest_substring("aaaa") == 1
assert length_of_longest_substring("abba") == 2
assert length_of_longest_substring("pwwkew") == 3
assert length_of_longest_substring("你好你世") == 3
assert length_of_longest_substring("🙂a🙂") == 2
```

空格和標點也是字元。若需求按使用者看到的字形計算，例如組合音標或由多個碼點構成的表情，應先明確規範化與字素分割規則；本實現比較碼點，不會自動把這些序列當成一個字元。

## 常見追問

**怎樣返回具體子串？** 更新 `best` 時同時儲存起點，結束後只切片一次。若多個子串同樣長，可以按約定保留最早出現的一個。

**為什麼不能排序後去重？** 排序會破壞原字串的連續性；去重得到不同字元總數，也無法反映它們能否共同位於某個連續區間。

## 參考資料

- 國內：[JavaGuide：雙指標與滑動視窗](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/algorithms/two-pointers-and-sliding-window.md)：借鑑可變視窗的加入、修復與更新順序，說明正文中視窗內始終無重複的不變數。
- 國內：[labuladong：滑動視窗演算法核心程式碼模板](https://labuladong.online/zh/algo/essential-technique/sliding-window-framework/)：依據單向指標和視窗收縮的分析，解釋正文中左端不能回退及巢狀收縮仍為線性時間的原因。
- 國內：[Doocs LeetCode Wiki：無重複字元的最長子串](https://leetcode.doocs.org/lc/3/)：參考計數收縮解法，說明正文中它與最近位置跳轉法維護同一合法視窗的不同方式。
- 國外：[USACO Guide：Two Pointers](https://usaco.guide/silver/two-pointers)：借鑑連續區間中單向指標的攤還分析，解釋正文中收縮迴圈總移動次數為 O(n) 的複雜度。
- 國外：[Python：Unicode HOWTO](https://docs.python.org/3/howto/unicode.html)：依據 Unicode 碼點、編碼和組合字元的區別，界定正文實現的字元單位及字形需求需要額外處理的條件。

---

## [Q-0293] HashMap 的原理是什麼？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0293
- **考點聚焦**：雜湊定位、衝突與擴容。雜湊定位桶，桶內比鍵處理衝突，負載增大時擴容；Java HashMap 連結串列達條件可樹化，執行緒安全需另外保證。

## 核心回答

以 **`OpenJDK` 25 的 `java.util.HashMap`** 為例，它用“**陣列定位桶、桶內比較鍵、隨負載擴容**”實現鍵值對映。桶中的衝突節點通常組成連結串列，符合條件時可轉換為紅黑樹。

1. **定位桶**：取鍵的 `hashCode()`，將高位與低位混合得到內部 `hash`，再用 `hash & (容量 - 1)` 定位陣列下標。陣列容量保持為 2 的冪，便於定位和擴容遷移。
2. **處理衝突**：落在同一桶不代表是同一個鍵，還要比較儲存的 `hash` 及鍵的引用或 `equals()`。相同鍵更新值，不同鍵繼續在連結串列或樹中查詢、插入。
3. **查詢**：按同樣方式定位桶，再找匹配的鍵。雜湊分佈良好時，`get`、`put` 通常具有平均常數時間的表現；衝突嚴重時會變慢。
4. **擴容**：新增對映超過容量與負載因子對應的閾值後，通常把陣列擴為兩倍並重新分配桶內節點，降低擁擠程度。

`HashMap` 允許一個 `null` 鍵和多個 `null` 值，不保證遍歷順序，也不提供併發修改的執行緒安全保證。樹化改善衝突嚴重時的查詢，不能替代正確的雜湊設計和併發控制。

## 為什麼既要 hash，又要 equals？

`hash` 用來縮小查詢範圍，`equals()` 才決定兩個不同物件在業務上是否代表同一個鍵。兩個鍵的 `hash` 相同，可能只是雜湊碰撞；即使內部 `hash` 不同，也可能因陣列只取其中部分位而進入同一個桶。

因此，自定義鍵需要遵守 `equals()` 與 `hashCode()` 的約定：**相等的物件必須具有相同的 `hashCode`，不相等的物件允許碰撞。** 只重寫 `equals()` 而沒有相應重寫 `hashCode()`，可能使邏輯相等的鍵落入不同位置，破壞預期的查詢和去重行為。

鍵存入後，也不應再修改參與這兩個方法判斷的欄位。節點儲存的是插入時算出的 `hash`，後來欄位變化可能使查詢去另一個桶查詢；物件還在 `Map` 中，卻不能按原來的預期找到。擴容也不會替應用修復可變鍵的語義。

## 連結串列、紅黑樹和擴容各解決什麼？

連結串列讓多個不同鍵能夠共存在同一桶中，但查詢可能要逐個比較。衝突鏈較長時，實現會嘗試樹化：表較小時優先擴容，讓節點有機會分散到更多桶；表已經足夠大，才把相應桶轉成紅黑樹，以控制長鏈帶來的查詢開銷。樹節點結構更復雜，所以不會從一開始就把所有桶都建成樹。

擴容關注整個表的負載，樹化關注某一個桶的嚴重衝突，兩者不是同一個觸發條件。預設負載因子是 0.75；例如陣列容量為 16 時，常見閾值是 12。這裡的容量指桶數，`size` 指鍵值對映數量，不是陣列裡非空桶的數量；預設構造也通常將實際陣列分配留到首次插入時。

容量翻倍後，連結串列節點利用**已儲存的 `hash`** 拆成兩組，不必重新呼叫每個鍵的 `hashCode()`：節點要麼保留在原下標，要麼移動到“原下標 + 舊容量”。決定因素是 `hash` 中與舊容量對應的那一位。

例如舊容量為 16，內部 `hash` 為 3 和 19 的兩個鍵都在下標 3；擴到 32 後，前者仍在 3，後者移到 19。擴容減少了這兩個鍵的桶衝突，但仍要遷移節點並分配新陣列，所以已知規模時可以合理預估初始容量，減少反覆擴容，也避免過度預分配。

## 常見追問

**變成紅黑樹後就一定很快嗎？** 仍依賴鍵的 `hash` 和比較性質。樹結構有助於處理長鏈，但大量相同 `hash`、鍵又難以區分等情況仍可能增加搜尋工作，不能把任何輸入下的查詢都保證為常數或對數時間。

**為什麼不能直接讓多個執行緒同時寫？** `HashMap` 的節點連線、陣列替換、計數等操作沒有統一的併發協調，可能出現覆蓋、丟失更新或遍歷異常。需要併發訪問時，可使用合適的併發 `Map` 或外部同步；涉及“先判斷再更新”的複合業務操作，還要明確整體的原子性。

**遍歷丟擲 `ConcurrentModificationException` 就算併發保護嗎？** 不是。fail-fast 是盡力發現不合規結構修改的診斷機制，不保證每次都能檢測到，也不能用它建立執行緒安全。

## 參考資料

- 國內：[JavaGuide：HashMap 原始碼分析](https://javaguide.cn/java/collection/hashmap-source-code.html)：借鑑桶定位、put/get 與擴容的流程，說明正文中查詢寫入以及容量、對映數量和負載閾值的區別。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：儲存結構與索引計算部分解釋陣列、連結串列和紅黑樹怎樣處理衝突，以及容量採用 2 的冪的作用。
- 國內：[沉默王二：Java HashMap 詳解](https://javabetter.cn/collection/hashmap.html)：參考 hash 計算與擴容示例，解釋正文中桶掩碼、高低位混合和容量翻倍後節點分散的機制。
- 國外：[Java SE 25：HashMap](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/util/HashMap.html)：官方效能、負載因子、順序和同步約定說明 HashMap 提供什麼保證，以及 fail-fast 為什麼不是併發控制。
- 國外：[Java SE 25：Object](https://docs.oracle.com/en/java/javase/25/docs/api/java.base/java/lang/Object.html)：`equals()` 與 `hashCode()` 的契約說明如何正確實現自定義鍵，以及相等與雜湊碰撞之間的區別。

---

## [Q-6197] 求包含目標字串全部字元的最小覆蓋子串。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6197
- **考點聚焦**：字元計數與視窗收縮。維護目標字元所需次數，右擴直到全部滿足，再左縮更新最短區間；重複字元按頻次計，不只看是否出現。

## 核心回答

我會用滑動視窗。先統計目標串裡每種字元要幾個，再維護視窗總共還缺幾個字元。右端不斷向右擴，只有新進的字元填補了一個缺口，才把總缺口減 1。缺口歸零後，視窗已經覆蓋目標，就一邊記錄當前最短區間，一邊從左邊縮，直到重新缺少某個字元，再繼續擴右端。

重複字元按出現次數算。例如目標是 `"AAC"`，視窗裡必須有兩個 `A` 和一個 `C`。在 `"XAABZAC"` 中，讀到末尾的 `C` 才首次覆蓋，此後可以依次挪掉 `X` 和第一個 `A`，得到最短視窗 `"ABZAC"`。再挪掉一個 `A` 就不夠了。

## Python 實現

```python
def min_window(source: str, target: str) -> str:
    if not target or len(target) > len(source):
        return ""

    deficit = {}
    for char in target:
        deficit[char] = deficit.get(char, 0) + 1

    missing = len(target)
    left = best_start = 0
    best_size = len(source) + 1

    for right, char in enumerate(source):
        if char in deficit:
            if deficit[char] > 0:
                missing -= 1
            deficit[char] -= 1

        while missing == 0:
            size = right - left + 1
            if size < best_size:
                best_start, best_size = left, size

            removed = source[left]
            if removed in deficit:
                deficit[removed] += 1
                if deficit[removed] > 0:
                    missing += 1
            left += 1

    if best_size > len(source):
        return ""
    return source[best_start : best_start + best_size]
```

## 怎樣判斷視窗滿足要求？

`deficit[char]` 是目標要求的次數減去視窗已有的次數。正數表示還缺，零表示剛好夠，負數表示有多餘。加入字元之前要先看差值是否為正，才能判斷它是否補了一個缺口。移出字元則先把差值加 1，再看是否變得短缺。這樣總缺口為 0 就等價於所有字元的次數都已達標。

視窗尚未覆蓋時，從左邊移出字元只會讓現有字元變少，所以繼續擴右端。視窗覆蓋時，先計入候選，再嘗試收縮。某個左端被移出前，與當時右端組成的區間已經計入候選。將來用相同左端只會得到更長的區間，因此無需回退。找不到覆蓋或目標為空時返回空串，等長最短結果取最靠左的一個。

設源串長 `m`、目標串長 `n`，目標有 `d` 種不同字元。兩個指標各最多前進 `m` 步，按雜湊表操作平均常數計算，時間為 `O(m + n)`。只在表裡存目標字元，額外空間為 `O(d)`，另有擷取返回串的空間。

## 參考資料

- 國內：[Doocs 開源社群：最小覆蓋子串](https://leetcode.doocs.org/lc/76/)：用於核對需要按出現次數覆蓋，以及覆蓋後逐步縮短視窗的寫法。
- 國內：[labuladong：滑動視窗演算法核心程式碼模板](https://labuladong.online/zh/algo/essential-technique/sliding-window-framework/)：用於核對字元移入、移出及在收縮前記錄候選的順序。
- 國內：[程式碼隨想錄：最小覆蓋子串](https://programmercarl.com/hot100/0076.minimum-window-substring.html)：用於核對覆蓋後可能連續移出多個多餘字元，寫成 `while` 才能找到更短的視窗。
- 國內：[PhilFan：最小覆蓋子串](https://note.philfan.cn/CS/LeetCode/substring/problems/76-minimum-window-substring)：用於核對用大於源串長度的初值區分未找到答案，並在最後按起點和長度擷取。
- 國外：[NeetCode：Minimum Window Substring](https://neetcode.io/solutions/minimum-window-substring)：用於核對空目標直接返回，以及重複字元要按確切次數判斷。
- 國外：[GeeksforGeeks：Smallest Window Containing All Characters](https://www.geeksforgeeks.org/dsa/find-the-smallest-window-in-a-string-containing-all-characters-of-another-string/)：用於核對等長答案時保留起點最早的視窗。

---

## [Q-0142] 合併重疊區間。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0142
- **考點聚焦**：排序合併與區間邊界。按左端排序，當前區間左端不超過已合併右端就延長右端，否則開新區間；先約定端點相接是否算重疊。

## 核心回答

**先按左端點從小到大排序，再依次把新區間和結果的最後一段比較。** 如果新區間的左端點不超過最後一段的右端點，就把兩段合在一起，右端點取較大值。否則中間已經出現空隙，直接把新區間加入結果。後面的區間起點只會更靠右，所以這道空隙之後也不會被填上。排序加線性掃描，總時間是 O(n log n)。

按閉區間 `[start, end]` 處理，假定 `start <= end`。例如 `[1, 4]` 和 `[4, 6]` 都包含 4，合併後是 `[1, 6]`。結果按左端點升序排列，每兩段之間都留有空隙，並恰好覆蓋輸入區間的並集。

## Python 實現

```python
def merge_intervals(intervals: list[list[int]]) -> list[list[int]]:
    merged: list[list[int]] = []

    for start, end in sorted(intervals, key=lambda interval: interval[0]):
        if not merged or start > merged[-1][1]:
            merged.append([start, end])
        else:
            merged[-1][1] = max(merged[-1][1], end)

    return merged
```

`sorted()` 建立新的外層列表。每次加入結果時，`[start, end]` 也會建立新的區間列表，因此更新結果的右端點時不會改動輸入。空列表直接得到 `[]`，單點區間如 `[4, 4]` 仍包含一個點。

## 為什麼只看結果的最後一段？

掃描過程中，`merged` 覆蓋了所有已經處理的區間，且按左端點升序排好、互不重疊。更早的區間與最後一段之間已經出現空隙，而當前區間的左端點不小於最後一段的左端點，因此當前能接上的至多是最後一段。

如果當前左端點不超過最後一段的右端點，兩段的並集仍是一整段。左端點已經是兩者中較小的，右端點取兩者較大值，才能保留原有覆蓋範圍。如果當前左端點在最後一段的右側，就出現新的空隙。後續區間的左端點都不小於當前左端點，因此空隙左側那段的邊界已經確定。

例如輸入 `[[7, 9], [3, 4], [12, 12], [1, 7], [8, 10]]`，排序後先保留 `[1, 7]`，讀到被包含的 `[3, 4]` 時右端仍是 7，讀到 `[7, 9]` 和 `[8, 10]` 時依次把右端擴到 9 和 10。最後的 `[12, 12]` 單獨成段，返回 `[[1, 10], [12, 12]]`。

## 複雜度和端點約定

- **時間。** 排序最壞 O(n log n)，掃描 O(n)。若已保證輸入按左端點有序，可以直接掃描，時間降到 O(n)。
- **空間。** 僅掃描用 O(1) 額外空間。此實現還要建立排序副本和使用排序工作區，因此除輸出外的額外空間是 O(n)。若最後有 `m` 段，返回結果佔 O(m)。
- **半開區間。** 若輸入是非空的 `[start, end)`，業務只合併有實際重疊的區間，則 `[1, 4)` 和 `[4, 6)` 分開儲存，程式碼中新開一段的條件改為 `start >= merged[-1][1]`。若業務還希望壓縮連續覆蓋範圍，這兩段也能合成 `[1, 6)`，覆蓋範圍相同。
- **只求段數。** 掃描時只需保留當前合併段的右端點和段數，每次遇到空隙就把段數加一，省去結果列表。

## 參考資料

- 國內：[程式碼隨想錄：合併區間](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/0056.%E5%90%88%E5%B9%B6%E5%8C%BA%E9%97%B4.md)：借鑑按左端點排序後只更新合併結果右端點的做法。
- 國內：[Doocs：合併區間](https://leetcode.doocs.org/lc/56/)：參考起點遞增、後續區間無法補上既有空隙的論證，解釋為什麼只需比較最後一段。
- 國內：[ITCharge：合併區間](https://algo.itcharge.cn/solutions/0001-0099/merge-intervals/)：借鑑從空結果開始的掃描寫法，使空輸入和首個區間走同一段程式碼。
- 國內：[清華大學出版社：《藍橋杯演算法入門（Python）》](https://www.tup.tsinghua.edu.cn/upload/books/yz/106659-01.pdf#page=29)：借鑑區間合併的計數變體，只保留當前右端點和已開啟的段數。
- 國外：[NeetCode：Merge Intervals](https://neetcode.io/solutions/merge-intervals)：按題解的相交判定核對公共端點的情況，正文將相接的閉區間合成一段。
- 國外：[CPython：列表排序實現說明](https://github.com/python/cpython/blob/v3.14.6/Objects/listsort.txt)：核對列表排序可能使用線性大小的臨時緩衝區，供實現的空間分析使用。

---

## [Q-0969] 布隆過濾器在專案中如何使用，判斷存在或不存在時業務如何處理？

- **難度**：進階 ｜ **題型**：原理機制 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0969
- **考點聚焦**：確定不存在與可能存在。過濾器判不存在可擋回源，判可能存在仍查快取/庫；新增資料先同步，誤判不能直接當存在。

## 核心回答

布隆過濾器適合作為**精確查詢之前的快速存在性過濾**：返回“不存在”時，在過濾器完整、同步正確的前提下可以跳過後端查詢；返回“可能存在”時，繼續查快取或資料庫，不能直接當作資料真實存在。

## 專案裡的請求路徑

以防止查詢不存在的商品 ID 造成快取穿透為例：

1. 先完成引數校驗、身份與許可權檢查；命中快取即可按業務規則返回。
2. 快取未命中，再查布隆過濾器。判斷“不存在”且當前過濾器可靠時，返回約定的未找到結果，減少無效資料庫請求。
3. 判斷“可能存在”時查資料庫。查到就返回並回填快取；查不到屬於可能的假陽性，可以結合短期空值快取、限流等減少重複回源。

布隆過濾器儲存的是某類業務 ID 是否被登記，不能替代鑑權、資料內容和狀態校驗。放在 RAG 文件抓取前，也只能幫助判斷 URL 或文件鍵是否可能見過，不能證明文件與查詢相關。

## 為什麼存在會誤判，不存在通常可靠

底層是位陣列和多個雜湊對映。插入元素時，把它對映到的位都設為 1；查詢時，只要有一位為 0，就能排除它已被插入。若所有位都是 1，這些位也可能由其他元素共同置位，所以只能說“可能存在”。

例如插入 A 時設定位 1、4，插入 B 時設定位 2、6。未插入的 C 如果恰好對映到 1、6，也會被判為可能存在；對映到 0、6 的 D 則會被排除。這是說明碰撞的假設對映，不代表真實雜湊函式的實測結果。

**演算法沒有假陰性，不等於業務永遠不會誤攔。** 新增記錄尚未同步到過濾器、載入不完整、誤清位、讀到落後副本或鍵編碼不一致，都可能把資料庫裡已有的資料錯誤排除。

沿用 A、B、C、D 的假設對映，可以直接看到誤判來自哪裡：

> 📎 圖解說明：A和B共同置位後，未插入的C也命中全部位；D命中零位可被排除（原圖見 GitHub：`assets/questions/Q-0969/bloom-collision-df4ac20502.svg`）

C 的兩個 1 分別來自其他元素，不能據此確認 C 存在。D 的排除結論以過濾器完整且同步正確為前提；圖中位置用於解釋機制。

## 新增、刪除和重建怎樣處理

- **新增：** 明確資料庫記錄何時可對外查詢，並保證該時間點對應 ID 已進入可用過濾器。非同步同步存在視窗時，應提供增量集合、回源降級等補償，不能仍按完整過濾器直接攔截。
- **刪除：** 普通布隆過濾器不能隨意把相關位清零，因為其他元素可能共享這些位。保留舊位只會增加不必要的回源，最終由資料庫確認已刪除；需要刪除時可評估計數布隆或其他結構，並遵守其使用條件。
- **重建：** 基於一致快照裝載，補齊期間增量，核驗後切換版本。重建未完成、更新延遲過大或過濾器不可用時，應按業務容量採用受限回源或明確降級，不應把故障解釋成資料不存在。

## 怎樣確定業務是否適合

快取穿透場景中，假陽性主要代價是多查一次資料庫，通常可以承受。精確去重、使用者名稱唯一或支付冪等場景中，若把“可能存在”直接當成重複並丟棄，可能損失合法請求，應再查精確集合或由資料庫唯一約束兜底。

上線時預估元素數量和目標假陽性率，並觀察容量、位佔用、回源率、更新延遲與重建狀態。元素持續增加而不擴容或重建，過濾效果會變差。過濾器降低的是後端無效查詢量，不會自動解決熱點鍵過期、併發回填或所有快取故障。

## 參考資料

- 國內：[JavaGuide：布隆過濾器](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/bloom-filter.md)：借鑑位陣列、多雜湊與碰撞機制，解釋正文中假陽性從何而來。
- 國內：[WeThinkIn：布隆過濾器為什麼會誤判但不會漏判](https://github.com/WeThinkIn/AIGC-Interview-Book/blob/275fdf1eeb65e3b233081d3b8e74ff5d8eeb2e03/数据结构%26算法基础/05_字符串与高级数据结构高频考点.md#q-011)：依據插入完整性與抓取前置去重的使用條件，說明正文中無漏判前提以及過濾器不能證明文件相關的邊界。
- 國內：[小林coding：什麼是快取雪崩、擊穿、穿透](https://xiaolincoding.com/redis/cluster/cache_problem.html)：參考快取穿透的查詢路徑，組織正文中快取未命中後依過濾器結果決定是否回源的業務流程。
- 國外：[Redis：Bloom filter](https://redis.io/docs/latest/develop/data-types/probabilistic/bloom-filter/)：借鑑業務誤判容忍度、容量與目標誤判率的關係，說明正文中精確去重需後端確認及執行容量監測的取捨。
- 國外：[Google Guava：BloomFilter 33.4.8-jre](https://guava.dev/releases/33.4.8-jre/api/docs/com/google/common/hash/BloomFilter.html)：依據 mightContain 的真假語義與超容量退化，說明正文中可能存在仍需精確查詢、容量增加會降低過濾效果的原因。

---

## [Q-2623] 將扁平評論陣列整理成樹形結構。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2623
- **考點聚焦**：節點索引與父子關係重組。先以評論 ID 建節點對映，再按 parentId 將節點接到父節點 children；沒有父節點的作為根評論。

## 核心回答

先把每條評論複製成一個帶 `children` 的節點，用 `Map` 建立 **ID → 節點** 的索引。再按原輸入順序掃描各節點。沒有父 ID 的加入根列表，其他節點按 `parentId` 找父節點，再加入它的 `children`。第一遍已經把所有節點建好，因此回覆可以出現在父評論前面，同級評論也會保留原有次序。

這個問題通常返回根節點陣列，也就是一組評論樹。可以先說明根的約定。下面把 `null` 或預設的父 ID 當作頂層評論，`0` 仍可以是一個正常 ID。對於重複 ID、父節點不存在或成環，本例報告輸入錯誤。若輸入僅有一頁評論，介面可以選擇返回待補父評論的記錄，或把它們展示在單獨列表。

## JavaScript 實現

```js
function buildCommentForest(comments) {
  const nodes = new Map();
  const roots = [];

  for (const comment of comments) {
    if (comment.id == null || nodes.has(comment.id)) {
      throw new Error("评论 ID 缺失或重复");
    }
    nodes.set(comment.id, { ...comment, children: [] });
  }

  for (const node of nodes.values()) {
    if (node.parentId == null) {
      roots.push(node);
      continue;
    }

    const parent = nodes.get(node.parentId);
    if (!parent) {
      throw new Error("父评论不存在");
    }
    parent.children.push(node);
  }

  const queue = [...roots];
  for (let i = 0; i < queue.length; i++) {
    for (const child of queue[i].children) {
      queue.push(child);
    }
  }
  if (queue.length !== nodes.size) {
    throw new Error("评论关系存在环");
  }

  return roots;
}
```

例如輸入 ID 順序是 `7、3、0、9`，其中 7 回覆 0，3 回覆 0，0 和 9 是根。第一遍後的索引已經有 0，第二遍就能按序把 7 和 3 接到它下面。返回兩個根 `[0, 9]`，根 0 的 `children` 是 `[7, 3]` 對應的節點。

## 為什麼能檢查環？

第一遍排除了重複 ID，第二遍保證每個非根節點恰有一條邊指向存在的父節點。這樣，沿父指標走只能到達一個根，或最終重複訪問某個節點而進入環。環裡的節點及依賴它們的回覆無法從任何根向下訪問。從所有根迭代遍歷，一旦訪問總數小於輸入節點數，就知道存在環。單個節點把自己當父節點也會觸發這個檢查。

雜湊訪問按通常的均攤常數開銷估算，三輪處理各為 O(n)，額外空間 O(n)，輸出節點和佇列也都只儲存線性數量的物件或引用。轉換不會寫入原評論物件的 `children`，其他巢狀欄位仍是淺複製。如果後端一處返回字串 `"7"`、另一處返回數字 `7`，應在進入演算法前按資料契約統一型別。

## 參考資料

- 國內：[騰訊雲開發者社群：扁平資料結構轉 Tree 樹形結構](https://developer.cloud.tencent.com/article/2110952?from=15425&frompage=seopage)：參考先索引後掛接的線性構建方法。
- 國內：[阿里雲開發者社群：同一段程式碼寫 N 遍？通用樹結構一次搞定](https://developer.aliyun.com/article/1647896)：參考評論回覆場景以及掃描找子節點與按 ID 查詢的區別。
- 國內：[程式設計師 Sunday：扁平陣列如何轉換成樹形結構？](https://note.lgdsunday.club/frontend/q538-flat-array-to-tree/)：參考 ID 重複、缺失父節點和環需要明確輸入策略。
- 國內：[程式碼工匠：棧、佇列和樹](https://suijf.site/blog/articles/data-structure-stack-queue-tree-2019/)：參考用淺複製建立新節點及避免每個節點重複掃描全表。
- 國外：[philipstanislaus：performant-array-to-tree](https://github.com/philipstanislaus/performant-array-to-tree)：核對根標識可按輸入約定配置，部分樹需要另行處理父節點缺失。
- 國外：[D3：Stratify](https://d3js.org/d3-hierarchy/stratify)：核對已有樹工具對根和環的約束，本題保留多根的業務結果。

---

## [Q-3671] 發生雜湊衝突時有哪些解決方法？

- **難度**：基礎 ｜ **題型**：方案設計 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3671
- **考點聚焦**：鏈地址、探測與裝載率。鏈地址將衝突項放桶鏈或樹，開放定址在陣列探測空位；比較裝載率、刪除標記與快取區域性性，擴容需重新安排元素。

## 核心回答

**不同的鍵落到同一個桶或槽位時，常用拉鍊法和開放定址法。** 拉鍊法讓一個桶儲存多個條目，例如掛一條連結串列。查詢時先定位桶，再在桶內比較鍵。開放定址把條目放在表內的槽位中，遇到衝突就按預定順序繼續找位置，查詢也走同一條探測路徑。

實際選擇看負載、記憶體佈局和刪除頻率。拉鍊法更容易刪除桶裡的條目，也允許條目數超過桶數。開放定址少了外接桶鏈，線性探測的相鄰槽位訪問有較好的區域性性，但表越滿，越容易要探測很多次。頻繁刪除時，還要處理累積的刪除標記。

## 兩種方法怎麼存和查？

| 方法     | 衝突後如何存放                                                     | 主要開銷                                                                       |
| -------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------ |
| 拉鍊法   | 同桶條目留在同一條鏈上，每次比較實際鍵，已有鍵就更新值             | 鏈越長，查詢越慢。鏈節點通常有額外連結開銷，有的實現會在滿足條件時把長鏈改為樹 |
| 開放定址 | 根據鍵生成一串槽位，存放時選擇合適位置，讀取和刪除沿同樣的路徑查詢 | 表越滿，連續探測越多。線性探測容易聚集，刪除也要保留探測路徑的語義             |

開放定址裡，**線性探測**每次走下一格，走到末尾就從頭繼續，簡單但可能形成很長的連續佔用區。**二次探測**用平方項改變偏移量，減少連續聚集，表容量與探測公式要配合設計，否則可能還有空位卻探不到。**雙重雜湊**用第二個雜湊函式給每個鍵生成步長，步長與容量互質時，探測序列可以走遍所有槽位。

## 為什麼刪除後不能直接留一個空槽？

以容量為 7、初始位置為鍵對 7 取餘的線性探測表為例。按順序插入 3、10、17，它們的起點都是槽位 3，最終分別落在槽位 3、4、5。

如果把槽位 4 清成從未用過的空槽，查詢 17 時經過槽位 3，隨後會在槽位 4 提前停止。給槽位 4 留下**刪除標記**，查詢就會跳過它，繼續在槽位 5 找到 17。再次插入時可以記住第一個刪除標記，仍要繼續確認後面有沒有同名鍵，確認沒有以後再複用該槽，避免存出同一個鍵的兩份記錄。

## 負載和擴容有什麼影響？

設 n 為有效條目數，m 為桶或槽位數，負載因子是 n/m。拉鍊法在分佈足夠均勻時，桶內查詢的平均成本隨負載因子增長，常寫為 O(1 + n/m)。開放定址還要考慮刪除標記佔用了多少槽位，因為未命中的查詢經過這些位置仍不能停下。雜湊分佈好、負載受控時，兩種方式的查詢通常都接近期望 O(1)。簡單拉鍊或線性探測在聚集嚴重時，單次查詢可以退化為線性掃描。

擴容改變了容量對應的桶位置或探測路徑，因此要按新表的規則重新安排有效條目。開放定址也可以在不擴大容量的情況下重建表，清掉刪除標記。

## 參考資料

- 國內：[OI Wiki：雜湊表](https://oi-wiki.org/ds/hash/)：核對拉鍊法的桶內比較鍵流程，以及查詢成本隨平均桶長度變化的原因。
- 國內：[Hello 演算法：雜湊衝突](https://github.com/krahets/hello-algo/blob/main/docs/chapter_hashing/hash_collision.md)：參考線性探測、二次探測和刪除標記的機制，解釋清成空槽為何會斷開搜尋路徑。
- 國內：[JavaGuide：雜湊表面試題總結](https://github.com/Snailclimb/JavaGuide/blob/50f02a5984c062fe7221629d0a6a40ec15c26fd7/docs/cs-basics/data-structure/hash-table.md)：用負載因子和擴容的說明比較表的佔用與訪問成本。
- 國內：[美團技術團隊：Java 8 系列之重新認識 HashMap](https://tech.meituan.com/2016/06/24/java-hashmap.html)：核對 Java 8 中桶鏈滿足條件時可轉換為樹的實現例子。
- 國外：[MIT 6.006：Hashing III — Open Addressing](https://courses.csail.mit.edu/6.006/fall09/lecture_notes/lecture07.pdf#page=3)：核對雙重雜湊的步長與容量互質的覆蓋條件，以及線性探測的連續聚集。
- 國外：[Open Data Structures：LinearHashTable](https://opendatastructures.org/ods-java/5_2_LinearHashTable_Linear_.html)：依據有效條目與非空槽位分開計數的實現，解釋刪除標記堆積和重建的關係。

---

## [Q-1967] 按巢狀重複規則解碼字串，例如 3[ab2[c]]。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1967
- **考點聚焦**：巢狀次數與棧式還原。數字累計次數，遇[壓字首/次數並清當前，遇]彈棧展開，支援多位次數和巢狀，限制輸出爆炸。

## 核心回答

**用棧儲存外層上下文，遇到右括號時先展開最近的一層。** 掃到數字就累計次數，遇到 `[` 把之前已經讀到的字首和本段次數壓棧，開啟一段新內容。遇到 `]`，將當前段乘以儲存的次數，追加到外層字首。普通字母按原順序加入當前段。

例如 `3[ab2[c]]`，內層 `2[c]` 得到 `cc`。它和同一層已經讀到的 `ab` 拼成 `abcc`，外層重複三次，結果是 `abccabccabcc`。

## Python 實現

下面假設輸入符合題目文法。次數為正整數，數字只出現在左括號前，括號正確配對，其餘是字母。對不可信尺寸，先檢查準備生成的長度，再實際展開。

```python
def decode_string(text: str, max_output: int = 100_000) -> str:
    stack = []
    parts = []
    size = 0
    count = 0

    for char in text:
        if "0" <= char <= "9":
            count = min(max_output + 1, count * 10 + int(char))
        elif char == "[":
            stack.append((parts, size, count))
            parts, size, count = [], 0, 0
        elif char == "]":
            prefix, prefix_size, repeat = stack.pop()
            expanded_size = prefix_size + size * repeat
            if expanded_size > max_output:
                raise ValueError("decoded output exceeds limit")
            prefix.append("".join(parts) * repeat)
            parts, size = prefix, expanded_size
        else:
            if size == max_output:
                raise ValueError("decoded output exceeds limit")
            parts.append(char)
            size += 1

    return "".join(parts)
```

多位次數用 `count * 10 + digit`。把計數限定在 `max_output + 1`，只要子段非空，任何更大的次數都一定超限。空串結果為空。若介面也負責校驗格式，還應檢查括號是否配對、數字後面是否為左括號等條件。

掃描輸入耗時 O(n)。每次閉括號都會建立一段字串，整體耗時還包括所有中間展開和最終拼接。設所有閉括號生成的字串長度之和為 W，最終輸出長度為 L，總時間 O(n + W + L)，空間 O(n + L)，其中顯式棧層數不超過括號巢狀深度。多層 `1[...]` 也可能反覆複製相同的長文字。

## 參考資料

- 國內：[Doocs · 字串解碼](https://leetcode.doocs.org/lc/394/)：核對巢狀文法及讀數、入棧和出棧恢復。
- 國內：[Jaqen · 字串解碼](https://leetcode.cn/problems/decode-string/solutions/2805323/zi-fu-chuan-jie-ma-by-jaqen-h-ghar-vti1/)：對照用字首和倍數配成一項來儲存狀態。
- 國內：[技術棧 · 力扣 HOT100 之棧](https://jishuzhan.net/article/1932428297786404865)：參考多位數字和區域性子串還原。
- 國內：[技術棧 · 劍斬 OFFER 字串解碼](https://jishuzhan.net/article/2010602246984744961)：參考閉括號觸發出棧後拼進上層的獨立雙棧實現。
- 國外：[WalkCCC · Decode String](https://walkccc.me/LeetCode/problems/394/)：對照遞迴和迭代實現裡的內層先完成。
- 國外：[GeeksforGeeks · Decode String](https://www.geeksforgeeks.org/dsa/decode-string-recursively-encoded-count-followed-substring/)：核對題目可顯式限定輸出長度，以及巢狀拆分方式。

---

## [Q-2803] 計算接雨水總量。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2803
- **考點聚焦**：兩側邊界與有效蓄水高度。每格水量=max(0,min(左側最高,右側最高)−高度)；可預處理兩側最大值，或用雙指標維護邊界以O(n)時間累加。

## 核心回答

**按列計算，水面由左右兩側最高柱子中較矮的一邊決定。** 對每一列，用這個水面高度減去當前柱高，再把各列的積水相加。左右最高值都把當前列算進去，差值就不會是負數。

想用常數空間，可以從兩端向中間掃描，分別記錄兩端已看到的最高值。哪一側的最高值更小，就先結算那一側的當前列。因為另一側已經找到了至少一樣高的邊界，接下來即使找到更高的柱子，這一列的水位也已經確定。每輪結算一列，時間 O(n)，額外空間 O(1)。

## Python 實現

輸入是非負整數柱高，每列寬 1。空陣列、單列和兩列的結果都是 0。

```python
def trap_water(height: list[int]) -> int:
    left, right = 0, len(height) - 1
    left_max = right_max = 0
    total = 0

    while left <= right:
        left_max = max(left_max, height[left])
        right_max = max(right_max, height[right])

        if left_max <= right_max:
            total += left_max - height[left]
            left += 1
        else:
            total += right_max - height[right]
            right -= 1

    return total
```

## 為什麼能提前結算較低邊界的一側？

進入比較時，`left_max` 是從陣列開頭到 `left` 的最大值，`right_max` 是從 `right` 到陣列末尾的最大值，兩邊都包含各自的指標位置。

當 `left_max <= right_max`，對 `left` 這一列來說，真實的右側最高值至少有 `right_max` 那麼高，因為從 `right` 到末尾都在它的右側範圍內。左側最高值已知，所以限定水面的就是 `left_max`。右側較低時同理。兩側最高值相等時，任選一側都能結算，程式碼取左邊。指標相遇時也只結算一次。

例如柱高是 `[4, 1, 3, 0, 2]`，高度為 1 的那一列可以接 2 單位水，水面由右側的 3 限制。高度為 0 的那一列也接 2 單位，由右側的 2 限制。其餘各列接不到水，總量為 4。

## 其他解法

- **前字尾最大值。** 從左往右預處理每個位置的字首最大值，從右往左預處理字尾最大值，再逐列取兩個最大值中的較小者。三次線性掃描，時間 O(n)，兩個陣列佔 O(n) 額外空間。
- **單調棧。** 也可以從左到右按橫向水層累計。棧裡存下標，柱高從棧底到棧頂非遞增。遇到高於棧頂的柱子就彈出凹槽底部，若仍有棧頂，它和當前柱子限定橫向邊界。水層的高度取兩邊較矮的柱高減去凹槽底部高度，寬度取兩邊界之間的列數。每個下標最多進出棧各一次，時間 O(n)，額外空間 O(n)。

## 參考資料

- 國內：[程式碼隨想錄：接雨水](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/0042.%E6%8E%A5%E9%9B%A8%E6%B0%B4.md)：採用先按列理解蓄水量的講法，把較低邊界與每列的積水對應起來。
- 國內：[Doocs：接雨水](https://leetcode.doocs.org/lc/42/)：依據前字尾最大值都包含當前列的定義，說明減去柱高後無需額外截斷。
- 國內：[ITCharge：接雨水](https://algo.itcharge.cn/solutions/0001-0099/trapping-rain-water/)：核對單調棧彈出後怎樣定位兩側邊界，以及橫向水層的寬與高。
- 國內：[OI Wiki：單調棧](https://next.oi-wiki.org/ds/monotonous-stack/)：借鑑遇到更高元素就彈出較矮元素的操作，解釋棧內柱高的順序。
- 國外：[NeetCode：Trapping Rain Water](https://neetcode.io/solutions/trapping-rain-water)：參考雙指標維護已見最高值的寫法以及只用常數額外空間的條件。
- 國外：[GeeksforGeeks：Trapping Rain Water Problem](https://www.geeksforgeeks.org/dsa/trapping-rain-water/)：採用已見右側最高值是當前列真實右邊界下界的論證，解釋為什麼較低一側可以提前結算。

---

## [Q-2459] 實現大數相加。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-2459
- **考點聚焦**：按位求和與進位傳播。從最低位同步相加並傳遞進位，短數按零補位，最後處理剩餘進位並翻轉結果。

## 核心回答

**模擬豎式加法，從兩個字串的末尾逐位相加，儲存進位。** 某個字串已經讀完時，它在該位按 0 處理。當前位相加後，餘數寫入結果，商作為下一位的進位。輸入都讀完後，如果還有進位，就再寫一位。結果是從低位到高位存的，最後一次反轉並拼接即可。

下面按兩個非空的非負十進位制整數字串處理，除 `"0"` 外無前導零。每次只轉換一個數字字元，可以處理不能放進機器整數的輸入。

## Python 實現

```python
def add_strings(first: str, second: str) -> str:
    i = len(first) - 1
    j = len(second) - 1
    carry = 0
    digits = []

    while i >= 0 or j >= 0 or carry:
        left_digit = int(first[i]) if i >= 0 else 0
        right_digit = int(second[j]) if j >= 0 else 0
        carry, digit = divmod(left_digit + right_digit + carry, 10)
        digits.append(str(digit))
        i -= 1
        j -= 1

    digits.reverse()
    return "".join(digits)


assert add_strings("709", "46") == "755"
assert add_strings("9999", "1") == "10000"
assert add_strings("0", "0") == "0"
```

## 怎樣保證最後一位進位不丟？

處理每一位前，緩衝裡已經儲存了更低位的正確結果，`carry` 是那些低位相加後傳到當前位的進位。兩位數字的和加上進位最多是 19，所以每輪除以 10 得到的新進位為 0 或 1，餘數正好是當前這一位。寫完該位後，這個關係對下一位仍成立。

例如 `709 + 46`，先算 `9 + 6 = 15`，記 5 進 1。十位算 `0 + 4 + 1 = 5`。百位只剩第一個數的 7，得到倒序數字 `[5, 5, 7]`。而 `9999 + 1` 會一直進位。兩個下標都到頭時，迴圈條件裡的 `carry` 讓最高位的 1 也進入結果。

## 複雜度與追問

設較長的輸入有 `L` 位，逐位掃描、反轉和拼接共用 **O(L)** 時間，結果緩衝佔 **O(L)** 空間，幾個下標與進位另佔 O(1)。逐位往字串頭部拼接會反覆複製已經寫好的數字。

如果允許前導零，可以在返回前去掉結果左側多餘的零，全為零時返回 `"0"`。如果允許負號，同號時加絕對值並處理符號，異號時先比較絕對值，再用較大絕對值減較小絕對值，按較大者決定符號。

## 參考資料

- 國內：[Doocs：字串相加](https://leetcode.doocs.org/lc/415/)：核對兩個指標越界時補 0、進位參與迴圈和逐位商餘拆分。
- 國內：[OI Wiki：高精度計算](https://oi-wiki.org/math/bignum/)：參考十進位制豎式、當前位寫餘數並向高位傳進位。
- 國內：[D瓜哥：LeetCode 415 字串相加](https://diguage.github.io/leetcode/0415-add-strings.html)：參考不同長度的對齊方式，以及把反覆前插改為順序追加和翻轉。
- 國內：[清華大學出版社《演算法設計與分析》：高精度資料儲存及運算](https://www.tup.tsinghua.edu.cn/upload/books/yz/103956-01.pdf#page=27)：參考高精度整數可逐位儲存和處理，避免把整個輸入轉成固定寬度整數。
- 國外：[GeeksforGeeks：Sum of two large numbers as Strings](https://www.geeksforgeeks.org/dsa/sum-two-large-numbers/)：核對逐位追加、反轉，並參考將全零結果規範成一個零的條件。
- 國外：[CP-Algorithms：Arbitrary-Precision Arithmetic](https://cp-algorithms.com/algebra/big-integer.html#addition)：參考長整數加法、借位減法與消除前導零，說明支援異號時需要先比較絕對值。

---

## [Q-4300] 用滑動視窗求和至少為目標值的最短連續子陣列。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-4300
- **考點聚焦**：非負視窗與最短區間。非負元素時右擴累計和，和≥目標就反覆左縮並更新最短長度；含負數則視窗單調性失效，可改字首和與單調佇列，先確認取值條件。

## 核心回答

先確認陣列元素都非負，並且目標值大於 0。用左右指標維護視窗和，右端每加入一個元素，就檢查視窗是否達標。只要和還大於等於目標，就先記下視窗長度，再從左端移出一個元素。一直縮到和低於目標，再繼續向右擴。最後返回記下的最短長度，無解返回 0。

例如陣列是 `[1, 2, 1, 3, 2]`，目標是 `5`。讀到 `3` 時，視窗和為 `7`，可以先後刪掉開頭的 `1` 和 `2`，記下長度 `4`、`3`，剩下 `[1, 3]` 時和跌到 `4`。加入最後的 `2` 後，又可以把前面的 `1` 刪掉，找到長度為 `2` 的 `[3, 2]`。

## Python 實現

```python
def min_subarray_length(nums: list[int], target: int) -> int:
    if target <= 0:
        raise ValueError("target must be positive")

    left = 0
    total = 0
    no_match = len(nums) + 1
    best = no_match

    for right, value in enumerate(nums):
        if value < 0:
            raise ValueError("nums must contain only nonnegative integers")
        total += value
        while total >= target:
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1

    return 0 if best == no_match else best
```

## 為什麼左指標可以一直向前？

固定右端後，如果當前視窗和不足，繼續從左邊刪非負數只會讓視窗和更小或相等，因此要先擴右端。如果視窗達標，就已經記過當前左端的這個長度。將來用同一左端擴到更靠右的位置，視窗只會更長，所以可以移過這個左端，看看同一右端還能縮短多少。

兩個指標各向右走至多 `n` 步，內層迴圈的總步數也至多為 `n`。時間複雜度是 `O(n)`，額外空間是 `O(1)`。元素可以為 0，左端仍會推進。目標為正保證了空視窗的和 0 會終止收縮。

## 陣列裡有負數怎麼辦？

例如 `[1, -1, 5]`，目標為 `5`。普通視窗讀到末尾時，先記下長度 3，然後移出開頭的 `1`，視窗和降到 4，於是停止收縮。但再移出 `-1`，和會回到 5，真正的最短視窗是 `[5]`。允許負數時，可以改用字首和加單調佇列，比較兩個字首和的差。

## 參考資料

- 國內：[Doocs 開源社群：長度最小的子陣列](https://leetcode.doocs.org/lc/209/)：用於核對返回最短長度、無解返回 0 的題意。
- 國內：[程式碼隨想錄：209. 長度最小的子陣列](https://programmercarl.com/algo/array/0209-minimum-size-subarray-sum.html)：用於核對迴圈收縮和左右指標累計移動次數。
- 國內：[HGNULB：LeetCode 209. 長度最小的子陣列](https://hgnulb.github.io/blog/2026/55813347)：用於核對含負數時的單調性失效和字首和加單調佇列的方向。
- 國內：[Zero2Leetcode：滑動視窗](https://cyberspace-cs.github.io/zero2Leetcode/02_algorithms/04-sliding-window/index.html)：用於核對視窗合法時先記長度、再移出左端元素的順序。
- 國外：[NeetCode：Minimum Size Subarray Sum](https://neetcode.io/solutions/minimum-size-subarray-sum)：用於核對右擴和左縮分別怎樣改變視窗和。
- 國外：[AlgoMonster：Shortest Subarray with Sum at Least K](https://algo.monster/liteproblems/862)：用於核對負數會破壞普通視窗的單調性，以及單調佇列中儲存的是字首和下標。

---

## [Q-3943] 求和為 K 的連續子陣列數量。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3943
- **考點聚焦**：字首和差值與歷史頻次。設當前字首和為 S，答案增加此前 S−K 出現次數，再登記 S；初始頻次表放入 0:1。

## 核心回答

我會從左往右累加，用雜湊表記錄每種字首和已經出現過幾次。假設當前字首和是 `S`，如果之前某個字首和是 `S - k`，從那個字首結束後到當前位置的連續子陣列，和就恰好是 `k`。所以每讀一個數，先把 `S - k` 的出現次數加到答案，再登記當前的 `S`。開始時放入 `{0: 1}`，表示讀到第一個數之前，有一個和為 0 的空字首。

例如 `nums = [1, -1, 1, 0]`，`k = 1`。讀到第三個數時，當前字首和是 1，之前有兩個和為 0 的字首，分別在陣列開始前和第二個數之後。因此，僅以第三個數結尾的答案就有兩個，分別是 `[1, -1, 1]` 和 `[1]`。四個位置分別貢獻 `1、0、2、2`，最終答案為 5。

## Python 實現

```python
def count_subarrays_with_sum(nums: list[int], k: int) -> int:
    frequency = {0: 1}
    prefix = 0
    count = 0

    for value in nums:
        prefix += value
        count += frequency.get(prefix - k, 0)
        frequency[prefix] = frequency.get(prefix, 0) + 1

    return count
```

雙重列舉可以固定左端後向右逐項累加，時間為 `O(n²)`。用字首和時，將 `P[i]` 定義為前 `i` 個元素之和。下標區間 `[l, r)` 的和是 `P[r] - P[l]`，其中 `l < r`。每輪固定一個右端 `r` 時，表裡恰好只登記了 `P[0]` 到 `P[r - 1]`。每次匹配到 `P[r] - k`，就對應一個不同的左端 `l`。每個有效區間只有一個右端，因此不會重複計數。

## 容易出錯的邊界

- **先查，再登記。** 如果先寫入當前字首和，`k = 0` 時就會把 `l = r` 的空區間也算進去。例子 `[0, 0]` 的三個有效區間是兩個單元素和整個陣列。
- **記錄次數。** 相同的字首和出現在不同位置，代表不同的左端。空陣列沒有非空區間，返回 0。
- **負數會改變視窗和的增減方向。** 例如 `[3, -1]` 要找和為 2 的區間，讀到 3 時就按“超過目標則縮窗”丟掉 3，會漏掉整個陣列。

陣列長度為 `n`，遍歷一次，每個位置只做常數次雜湊表操作，平均時間為 `O(n)`。最多記錄 `n + 1` 種字首和，最壞額外空間為 `O(n)`。

## 參考資料

- 國內：[Doocs 開源社群：和為 K 的子陣列](https://leetcode.doocs.org/lc/560/)：用於核對每輪先用歷史字首和計數，再登記當前字首和的不變數。
- 國內：[OI Wiki：字首和與差分](https://oi-wiki.org/basic/prefix-sum/)：用於推導區間和等於兩個字首和之差，以及空字首的初始值為 0。
- 國內：[D瓜哥：和為 K 的子陣列](https://diguage.github.io/leetcode/0560-subarray-sum-equals-k.html)：用於核對頻次表的鍵是字首和，值是該字首和出現的位置數。
- 國內：[qiyu-lu：和為 K 的子陣列](https://qiyu-lu.github.io/algorithms/%E5%AD%90%E4%B8%B2/_560_SubarraySum/)：用於核對零字首只登記一次，以統一統計從陣列開頭出發的區間。
- 國外：[NeetCode：Subarray Sum Equals K](https://neetcode.io/solutions/subarray-sum-equals-k)：用於核對負數使常規滑動視窗失去單調性，以及 `k = 0` 時的更新順序。
- 國外：[GeeksforGeeks：Count Subarrays having Sum K](https://www.geeksforgeeks.org/dsa/number-subarrays-sum-exactly-equal-k/)：用於核對同一個右端有多個有效左端時，需要把匹配的完整頻次累加。

---

## [Q-0738] 使用 rand7 實現 rand10。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0738
- **考點聚焦**：等機率對映與拒絕取樣。兩次 rand7 得1..49均勻值，只收1..40再模10對映，41..49重試；接受區間讓每個輸出恰對應4種狀態。

## 核心回答

兩次獨立呼叫`rand7`，組合成49個等機率狀態：x=(a−1)×7+b，範圍1至49。只接受1至40，再按餘數對映到1至10；41至49拒絕後重試。接受區間長度是10的倍數，每個結果恰有4個對應狀態，因此無偏。

前提是每次`rand7`獨立且在1至7均勻。直接把兩次結果相乘並不會生成均勻的1至49，例如1只有(1,1)，6有多種因子組合，有些數還根本不能產生。

## Python實現

透過引數傳入題目提供的`rand7`，便於測試；線上判題時也可以直接呼叫全域性`rand7`。

```python
def rand10(rand7):
    while True:
        a = rand7()
        b = rand7()
        x = (a - 1) * 7 + b
        if x <= 40:
            return (x - 1) % 10 + 1
```

這裡沒有呼叫其他隨機源。若x=1返回1，x=40返回10；x=41及49都重新取樣。不能對全部49個狀態直接取模，因為有的結果對應5個狀態，有的只有4個。

將兩次呼叫分別放在行和列，49 個狀態的接受與拒絕範圍就很清楚：

> 📎 圖解說明：7乘7狀態格中1到40接受、41到49拒絕，每個輸出對應四個接受狀態（原圖見 GitHub：`assets/questions/Q-0738/rand7-grid-849c46fadf.svg`）

格內數字是 x，顏色對應最終輸出。只有兩次呼叫獨立且均勻，49 格才等機率；被拒絕時重新取樣，不能直接給最後九格分配結果。

## 為什麼拒絕重試仍然均勻

任意一個輸出j，在單輪中有4個可接受狀態，機率為4/49；拒絕一輪機率9/49。考慮可以先失敗任意多輪：

```text
P(输出j) = (4/49) × [1 + 9/49 + (9/49)² + …]
         = (4/49) / (1 - 9/49)
         = 1/10
```

對每個j都相同，因此多次拒絕不改變最終分佈。若隨機源有偏或呼叫相關，這個證明就不成立，不能靠取模自動修復。

## 複雜度與呼叫次數

每輪2次`rand7`，成功機率40/49，期望輪數49/40，期望呼叫數為2×49/40=2.45。也可用遞推E=2+(9/49)E得到相同結果。

期望時間O(1)、額外空間O(1)，但最壞重試次數沒有有限上界；在獨立均勻前提下，持續失敗機率趨於0，幾乎必然終止。若追問減少呼叫，可繼續回收被拒絕狀態中殘餘的隨機性再擴充套件範圍，但要重新證明每階段的均勻性，不能直接把41至49隨意對映。

## 如何檢查實現

列舉全部49種輸入對，確認對映一一覆蓋1至49，接受的40種中每個輸出出現4次；再用可控輸入序列覆蓋一次或多次拒絕後成功。大量隨機抽樣只能觀察頻率接近，不能代替上述等機率證明。

## 參考資料

- 國內：[Doocs：用Rand7實現Rand10](https://leetcode.doocs.org/lc/470/)：借鑑擴充套件到 49 個等機率狀態並拒絕多餘狀態的方法，說明正文中 rand7 到 rand10 的構造。
- 國內：[OI Wiki：條件機率與獨立性](https://oi-wiki.org/math/probability/conditional-probability/)：用條件機率解釋接受集合內仍均勻，不把取模當自動無偏。
- 國內：[OI Wiki：隨機變數的數字特徵](https://oi-wiki.org/math/probability/exp-var/)：用期望與全期望遞推計算呼叫次數。
- 國外：[LeetCode：Implement Rand10 Using Rand7](https://leetcode.com/problems/implement-rand10-using-rand7/description/)：依據原題均勻輸出且只使用 rand7 的限制，確定正文隨機源及拒絕重試的實現約定。
- 國外：[Python Software Foundation：random](https://docs.python.org/3.13/library/random.html)：依據隨機整數對映的均勻性要求，解釋正文中不能把全部 49 個狀態直接取模的原因。

---

## [Q-3625] 求兩數之和。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-3625
- **考點聚焦**：補數雜湊與元素下標。用雜湊表儲存已見數及下標，當前查target−x，命中即返回；先查後存防複用同一元素，按題意處理多解與無解。

## 核心回答

**用雜湊表記錄已經讀過的數和它們的下標。** 讀到當前值 `x` 時，另一個數只能是 `target - x`。先在表裡查這個補數，找到就返回它的下標和當前下標，沒找到才記下當前值。這樣配到的始終是兩個不同位置，相同數值也能配對。整個演算法掃描一遍，期望時間 O(n)，額外空間 O(n)。

這裡返回原陣列中任意一對滿足條件的下標，無解返回 `None`。

## Python 實現

```python
def two_sum(nums: list[int], target: int) -> tuple[int, int] | None:
    seen: dict[int, int] = {}

    for index, value in enumerate(nums):
        complement = target - value
        if complement in seen:
            return seen[complement], index
        seen[value] = index

    return None
```

搜尋下標 `index` 時，表中每個下標都在它左邊。只要某對下標能湊出目標，遍歷到這一對中靠右的位置時，靠左的值就已經在表裡。若有重複值，賦值會保留它最近一次出現的下標，該下標照樣可以配對。

例如目標為 12，掃描 `[6, 1, 6]`。第一個 6 到來時表為空，先把它的下標 0 記下。讀到第二個 6 時查到下標 0，於是返回 `(0, 2)`。若陣列只有一個 6，掃描結束後返回 `None`。

## 複雜度與題目變體

- **雜湊表。** 在雜湊查詢和寫入期望為常數時間的口徑下，掃描總時間是 O(n)。最壞需要為 n 個不同的數記錄下標，額外空間是 O(n)。
- **暴力列舉。** 檢查每對滿足 `i < j` 的下標，最壞需要 O(n²) 時間和 O(1) 額外空間。
- **排序加雙指標。** 先保留每個數的原下標再排序，分別用左右指標指向最小和最大的剩餘候選。兩數和偏小時右移左指標，偏大時左移右指標。排序時間 O(n log n)，儲存帶下標的副本佔 O(n) 空間。若輸入本來有序，直接掃描即可。

如果要返回**所有下標對**，需要為同一個值儲存此前出現的全部下標。每讀到一個元素，就用它的補數對應的下標逐一生成配對，然後再記錄當前下標。若一共輸出 m 對，期望時間為 O(n + m)，返回結果佔 O(m) 空間。

## 參考資料

- 國內：[程式碼隨想錄：兩數之和](https://github.com/youngyangyang04/leetcode-master/blob/b43def349578bdbda371f00da505d3099374910d/problems/0001.%E4%B8%A4%E6%95%B0%E4%B9%8B%E5%92%8C.md)：借鑑用數值作鍵、下標作值的說明，讓一次查詢同時判斷補數存在並取得下標。
- 國內：[Doocs：兩數之和](https://leetcode.doocs.org/lc/1/)：採用先查詢、再寫入的順序，解釋只有一個元素時為什麼不會配到自己。
- 國內：[ITCharge：兩數之和](https://algo.itcharge.cn/solutions/0001-0099/two-sum/)：參考暴力方案按 `i < j` 列舉下標對的寫法和複雜度。
- 國內：[Hello 演算法：雜湊表](https://github.com/krahets/hello-algo/blob/main/docs/chapter_hashing/hash_map.md)：參考陣列掃描與按鍵查詢的開銷差別，說明補數查詢為何能省去內層掃描。
- 國外：[NeetCode：Two Sum](https://neetcode.io/solutions/two-sum)：採用排序前保留原下標的做法，補充雙指標解法及返回約定。
- 國外：[Python 官方教程：Dictionaries](https://docs.python.org/3/tutorial/datastructures.html#dictionaries)：核對字典鍵的存在性檢查以及同鍵賦值覆蓋舊值的行為。

---

## [Q-1081] 求字串陣列最長公共字首，處理空陣列和無公共字首情況。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-1081
- **考點聚焦**：公共字首邊界與空輸入。以首串為候選逐字元與各串比較，不同即截斷；空陣列返空，任何空串直接無公共字首。

## 核心回答

我會把所有字串從開頭對齊，從第 0 列開始比較。每一列都以首串的字元為基準，確認其他字串在這一列有字元、而且都相同。只要有一串在這一列已經結束，或者字元不同，就返回首串在這一列之前的部分。若首串全部比完，就返回它本身。空陣列在取首串之前直接返回空字串。

例如 `["interview", "interval", "internal"]` 的前五列都是 `inter`，下一列出現了 `v` 和 `n`，結果就是 `"inter"`。如果從第一列就不同，如 `["car", "dog"]`，或者陣列中含有一個空字串，結果都是 `""`。

## Python 實現

```python
def longest_common_prefix(strings: list[str]) -> str:
    if not strings:
        return ""

    first = strings[0]
    for position, character in enumerate(first):
        for word_index in range(1, len(strings)):
            word = strings[word_index]
            if position >= len(word) or word[position] != character:
                return first[:position]

    return first
```

檢查第 `position` 列前，前面的列已經對所有字串都驗證過，所以 `first[:position]` 一定是公共字首。如果當前列少了字元或不相同，任何更長的字首都會包含這一列，也就無法被所有字串共享。先檢查長度再取字元，才能正確處理 `["abcd", "ab", "abc"]` 這類短串恰好就是答案的情況。只有一個字串時，答案就是它本身。

設 `n` 是字串數量，`L` 是最短串的長度。非空陣列最多檢查 `L + 1` 列，每列最多檢查 `n` 個字串，所以最壞時間是 `O(n(L + 1))`。即使最短串為空，第 0 列也可能要看到它的位置才停。輔助空間為 `O(1)`，返回的字首長度為 `p` 時，擷取結果最多佔 `O(p)` 空間。

## 還可以怎樣求？

按字典序取最小和最大的兩個字串，只求它們的公共字首即可。因為有同一字首的字串在字典序中排成一段，如果兩個端點都在這一段，夾在中間的輸入也都共享該字首。可以一次遍歷記住兩個端點，省去排序。

## 參考資料

- 國內：[Doocs 開源社群：最長公共字首](https://leetcode.doocs.org/lc/14/)：用於核對以首串為基準一次檢查一列，以及掃完首串時的返回值。
- 國內：[D瓜哥：最長公共字首](https://diguage.github.io/leetcode/0014-longest-common-prefix.html)：用於核對出現差異時只擷取一次字首，以及取首串前的空陣列檢查。
- 國內：[HGNULB：LeetCode 14 最長公共字首](https://hgnulb.github.io/blog/2026/75574694)：用於核對已匹配列的不變數和首次不匹配就能確定答案的證明。
- 國內：[寒楓的開荒地：最長公共字首](https://docs.hanphone.cn/code-training/problems/leetcode/14.html)：用於核對長度檢查寫在字元訪問前，以及擷取時排除首次失配的位置。
- 國外：[NeetCode：Longest Common Prefix](https://neetcode.io/solutions/longest-common-prefix)：用於核對縱向掃描的開銷由最短串限制，以及出現空字串時的處理。
- 國外：[GeeksforGeeks：Longest Common Prefix](https://www.geeksforgeeks.org/dsa/longest-common-prefix/)：用於核對字典序首尾兩串共享的字首就是全體的公共字首。

---

## [Q-0009] 求陣列的最大連續子陣列和。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0009
- **考點聚焦**：連續子陣列的狀態轉移。維護以當前位置結尾的最大和 end=max(x,end+x)，全域性取最大；用首元素初始化以處理全負陣列。

## 核心回答

用 `Kadane` 動態規劃一次掃描。令 end 表示“必須以當前位置結尾的非空連續子陣列”的最大和；遇到 x 時，選擇從 x 重新開始，或接到上一段後面，即 end=max(x,end+x)。再用 best 記錄遍歷過的最大 end，時間O(n)、額外空間O(1)。

初始化為第一個元素，才能正確處理全負陣列；不能把答案初始為0，否則會錯誤地選擇題目不允許的空子陣列。

## 實現

下面按整數陣列、至少取一個元素的條件實現；空輸入顯式丟擲異常。

```python
def max_subarray(nums):
    if not nums:
        raise ValueError("nums must be non-empty")
    end = best = nums[0]
    for i in range(1, len(nums)):
        x = nums[i]
        end = max(x, end + x)
        best = max(best, end)
    return best
```

沒有用nums[1:]建立切片，因此額外空間保持O(1)。定長整數語言還要根據輸入範圍選擇足夠寬的累加型別。

## 為什麼只保留這一段就夠了

以i結尾的連續子陣列，如果不只含nums[i]，就必須由一個以i-1結尾的子陣列再加nums[i]構成。對所有候選都加同一個數時，之前較小的結尾和不會反超最大結尾和，因此一個end就能代表全部候選。

以[-2,1,-3,4,-1,2,1,-5,4]為例，end依次為-2、1、-2、4、3、5、6、1、5；best最終為6，對應[4,-1,2,1]。遇到-1時不必重開，因為前面4仍能貢獻正收益。真正應丟棄的是負的累計字首，而不是每個負元素。

對[-5,-2,-7]，end依次為-5、-2、-7，best為-2。單元素[3]直接返回3。

## 追問

**如何返回區間？** 當x大於end+x時，記錄新的候選起點；best變大時儲存當前起點與i。若有並列最大值，需要先約定取最早、最短或任意一個。

**還有別的推導嗎？** 子陣列和等於當前字首和減去其左邊的最小字首和。掃描時先用已有最小字首更新答案，再更新最小字首，避免讓左右端點相同而選到空段。

**允許空子陣列會怎樣？** 此時全負陣列可返回0，初始化和狀態定義都應隨之改變。它與本題的非空約束不同。

## 參考資料

- 國內：[Doocs：最大子陣列和](https://github.com/doocs/leetcode/blob/main/solution/0000-0099/0053.Maximum%20Subarray/README.md)：借鑑以當前位置結尾的狀態與兩種轉移，說明正文中 Kadane 演算法及滾動變數的由來。
- 國內：[程式碼隨想錄 / Carl：最大子序和](https://github.com/youngyangyang04/leetcode-master/blob/master/problems/0053.最大子序和.md)：解釋丟棄負字首與保留負元素的區別，檢查全負邊界。
- 國內：[OI Wiki社群：動態規劃基礎](https://github.com/OI-wiki/OI-wiki/blob/master/docs/dp/basic.md)：用狀態足夠描述子問題的原則解釋為何只保留最優結尾和。
- 國外：[LeetCode：Maximum Subarray](https://leetcode.com/problems/maximum-subarray/)：依據原題的非空連續子陣列約束，說明正文中全負輸入不能選擇空段、答案不能初始化為零的原因。
- 國外：[CP-Algorithms / e-maxx俄語演算法資料社群：Search the subarray with maximum sum](https://cp-algorithms.com/others/maximum_average_segment.html)：從最小字首和解釋另一種線性推導以及返回區間的方法。

---

## [Q-0569] 如何在超大規模的無序資料中求中位數？

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-0569
- **考點聚焦**：精確性、記憶體與外部處理。先核精確性、記憶體和可多遍掃描；能裝記憶體用快速選擇，裝不下按值域分桶或外部排序，近似需求可用摘要演算法。

## 核心回答

先確認資料型別、可用記憶體、能否修改或多遍掃描，以及要精確還是近似中位數。對於1200萬條這類規模，資料多並不自動意味著放不進記憶體。空資料則沒有中位數。能裝入記憶體時可用快速選擇，期望O(n)；不能裝下時，考慮按值域計數分桶或外部排序，而不是直接上兩個佔O(n)空間的堆。

按常見數值定義，奇數n取排序後中間值；偶數取第n/2與n/2+1個值的平均，這裡名次從1開始。若業務要求下中位數或上中位數，需先約定。

## 情況一：能放入記憶體

快速選擇選擇pivot，把資料分成小於、等於和大於它的部分，根據目標名次只繼續處理一側；重複值多時三路劃分可直接覆蓋一整段名次。隨機pivot通常給出期望O(n)，最壞O(n²)，嚴格最壞線性需要更強的選主元策略。

偶數需要兩個中央順序統計量，可以共同選擇或分別定位，不能只找到其中一個。若不能修改原陣列，複製的額外空間也應計入。

例如1200萬個32位整數的裸資料約48MB；64位則約96MB。若用`Python`物件列表，還有指標、物件與容器開銷，不能拿裸整數大小當程序記憶體。先做容量估計，再決定是否需要外存方案。

## 情況二：記憶體放不下，但允許多遍掃描

若整數值域小，直接統計每個值出現次數，再累計到中央名次，空間O(值域大小)。

值域較大時，可按數值區間分桶並計數，確定目標所在的桶，再掃描原資料只保留該桶，或繼續細分。若此前桶共有c條，原目標是第k小，則桶內目標為第k−c小。偶數的兩個目標可能落在不同桶，必須分別定位。

關鍵是按有序值域分桶，隨機雜湊分桶不能根據桶號判斷大小。分佈極度偏斜時不能假設每桶均勻；每輪需確認有效縮小範圍，處理重複值、邊界和落在同一值上的大量記錄。其代價主要是多輪掃描與I/O。

## 通用外存方案

將資料分成可放入記憶體的塊，各自排序寫成有序段，再做多路歸併，累計到所需中央名次即可停止。記憶體中只保留各段緩衝和歸併堆，但會產生臨時檔案及讀寫成本；歸併路數受緩衝、檔案控制代碼和儲存限制。

若資料只來一遍且需要持續返回精確中位數，可用最大堆/最小堆維護兩半，單次插入O(log n)、查詢O(1)，但總空間仍是O(n)。嚴格記憶體受限時，要改變儲存假設或接受有誤差保證的近似分位數方法，不能把兩個堆稱為常數空間方案。

## 參考資料

- 國內：[Doocs：陣列中的第K個最大元素](https://leetcode.doocs.org/lc/215/)：借鑑只遞迴目標分割槽的選擇演算法，解釋正文中將中位數轉成順序統計量後無需完整排序的原因。
- 國內：[Hello 演算法：Top-k問題](https://www.hello-algo.com/chapter_heap/top_k/)：依據堆保留候選的空間代價，說明正文中精確流式中位數的兩個堆仍需 O(n) 空間。
- 國內：[OI Wiki：遞迴與分治](https://oi-wiki.org/basic/divide-and-conquer/)：參考分解、遞迴與歸併的過程，說明正文中外部排序先形成有序段、再多路歸併定位中央名次的組織。
- 國外：[NumPy：numpy.partition](https://numpy.org/doc/2.3/reference/generated/numpy.partition.html)：依據第 k 位置就位並不要求兩側完全有序的性質，說明正文中選擇與完整排序的區別。
- 國外：[SQLite：Temporary Files Used By SQLite](https://www.sqlite.org/tempfiles.html)：借鑑排序臨時結構與記憶體不足後落盤的取捨，說明正文中外部排序的緩衝、臨時檔案和 I/O 成本。

---

## [Q-7942] 實現字串反轉，並處理空串、長度和邊界情況。

- **難度**：基礎 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-7942
- **考點聚焦**：字元交換與邊界驗證。按題目給定的字元表示選擇雙指標或等價實現，說明長度獲取、空輸入及奇偶長度的處理。

## 核心回答

**如果輸入是可修改的單位元組字元序列，從兩端交換，直到兩個位置相遇。** 每交換一對，就把兩個字元送到各自的目標下標。長度為 0 或 1 時沒有需要交換的對，奇數長度時最中間的字元原地保留。時間 O(n)，額外空間 O(1)。

## C++ 實現

```cpp
#include <cstddef>
#include <string>
#include <utility>

void reverse_text(std::string& text) {
    const std::size_t size = text.size();
    for (std::size_t left = 0; left < size / 2; ++left) {
        const std::size_t right = size - 1 - left;
        std::swap(text[left], text[right]);
    }
}
```

迴圈只執行 `size / 2` 次。這樣無符號長度為 0 時也不會先算出 `size - 1`。比如 `"abcde"`，交換 a/e 得 `"ebcda"`，再交換 b/d 得 `"edcba"`。這裡使用字串容器提供的長度。如果題目傳入裸陣列，可以讓呼叫者同時傳有效長度。若用 `strlen`，前提是它是以 NUL 結尾的 C 字串，中間沒有作為內容使用的 NUL。

## 追問：中文和 emoji 能直接這樣交換嗎？

如果輸入是 UTF-8 位元組串，直接交換位元組會破壞多位元組序列。應先決定一個待反轉單位。只要求反轉 Unicode 碼點時按碼點分段。如果要按使用者看到的字元反轉，包括組合音標和由多個碼點組成的 emoji，應按擴充套件字素簇分段，再反轉這些片段的順序。字串不可變或需要重新編碼時，要另計輸出或緩衝空間。

## 參考資料

- 國內：[Doocs · 反轉字串](https://leetcode.doocs.org/lc/344/)：核對 ASCII 前提、原地合同和雙指標走法。
- 國內：[程式碼隨想錄 · 344.反轉字串](https://programmercarl.com/algo/string/0344-reverse-string.html)：參考只遍歷一半、與對稱下標交換的寫法。
- 國內：[風間澈 · LeetCode 344](https://www.cnblogs.com/brucecui1998/p/23626217)：參考顯式儲存一個字元再完成交換。
- 國內：[技術棧 · 關於字串反轉的思考](https://jishuzhan.net/article/2088843988609417218)：對照下標初始化和指標向中間的更新條件。
- 國外：[WalkCCC · Reverse String](https://walkccc.me/LeetCode/problems/344/)：核對原地交換的線性時間、常數額外空間。
- 國外：[Unicode · Unicode Text Segmentation](https://unicode.org/reports/tr29/)：核對碼點與預設擴充套件字素簇的邊界區別。

---

## [Q-6679] 反轉字串中單詞的整體順序。

- **難度**：進階 ｜ **題型**：程式碼題 ｜ **優先度**：按崗位選讀
- **原文連結**：https://mianstack.com/question/q-6679
- **考點聚焦**：單詞提取與順序反轉。先按約定取出單詞，再逆序拼接；若要求原地，可先反轉全串再逐詞反轉，空格是否歸一化另按輸出要求處理。

## 核心回答

**先把字串拆成單詞，逆序取出這些單詞，再按一個空格拼接。** 單詞內部的順序保持原樣。按空白分詞時，開頭、結尾和連續空白都不會產生空單詞。比如輸入 `"  red   blue green  "`，結果是 `"green blue red"`。

## Python 實現

```python
def reverse_words(text: str) -> str:
    words = text.split()
    return " ".join(reversed(words))
```

這版約定 Python 的空白字元都是分隔符，包括空格、製表符和換行，輸出統一用普通空格。空串和全空白串都得到空串，單個單詞兩側的空白被去除。標點仍在它所在的單詞內。如果題目只允許普通空格作分隔，要使用 `split(" ")` 並顯式濾掉空項，保留其他字元。

設 `n` 為輸入長度，掃描、收集和拼接合計 O(n) 時間，分詞列表及詞片段最壞佔 O(n) 額外空間。`reversed(words)` 是迭代器，可避免額外的倒序列表。

## 追問：輸入是可修改的字元陣列，能原地做嗎？

可以先用讀寫指標去掉兩端空白、把每組分隔符壓成一個空格，再反轉這段有效區間，最後逐個反轉單詞。比如 `"ab cde"` 整段反轉後是 `"edc ba"`，逐詞反轉得到 `"cde ab"`。每個字元只交換常數次，耗時 O(n)，使用 O(1) 額外工作空間。由呼叫方按有效長度使用結果。Python 字串不可修改，從字串複製到字元陣列需要額外空間。

## 參考資料

- 國內：[Doocs · 反轉字串中的單詞](https://leetcode.doocs.org/lc/151/)：核對單詞反序、換位時空格歸一化規則。
- 國內：[Deng Jiajun · LeetCode 題目解法](https://github.com/Deng-Jiajun/LeetCode)：參考空格收攏與逐詞反轉的組合。
- 國內：[小杭呀 · 程式碼隨想錄演算法訓練筆記](https://www.cnblogs.com/coding-www/articles/18540550)：對照去除首尾空格與保留詞內順序的邊界。
- 國內：[技術棧 · 面試經典 150 題 DAY5](https://jishuzhan.net/article/1765940923717390338)：參考從尾部找單詞邊界的線性處理思路。
- 國外：[WalkCCC · Reverse Words in a String](https://walkccc.me/LeetCode/problems/151/)：交叉檢查整體和逐詞翻轉的實現。
- 國外：[Python · str.split](https://docs.python.org/3/library/stdtypes.html#str.split)：核對不傳分隔符時連續空白、全空白、空輸入的行為。

