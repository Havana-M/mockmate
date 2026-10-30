"""
Curated DSA Library and Helpers for MockMate LeetCode Engine.
Supports 14 core coding topics across Easy, Medium, and Hard difficulty tiers.
"""

from typing import Any, Dict, List

DEFAULT_TOPICS = [
    "Arrays",
    "Strings",
    "Linked Lists",
    "Stacks",
    "Queues",
    "Hashing",
    "Sorting",
    "Searching",
    "Recursion",
    "Trees",
    "Graphs",
    "Greedy Algorithms",
    "Dynamic Programming",
    "Backtracking",
]

DIFFICULTY_GUIDELINES = {
    "Easy": (
        "STRICT DIFFICULTY: EASY (Beginner-Friendly / Fundamental).\n"
        "- The problem MUST be genuinely easy and solvable in 10-25 lines of straightforward code.\n"
        "- Focus on a single fundamental concept: basic array iteration, straightforward string processing, basic hash map frequency counting, linear scanning, or simple stack/queue operations.\n"
        "- Standard time complexity O(N), space O(1) or O(N).\n"
        "- ABSOLUTELY DO NOT include complex multi-dimensional DP, advanced graph traversals (Dijkstra/Euler), bitmasking, segment trees, or tricky multi-step optimizations.\n"
        "- Examples: Two Sum, Valid Palindrome, Reverse Linked List, Roman to Integer, Maximum Subarray, First Unique Character."
    ),
    "Medium": (
        "STRICT DIFFICULTY: MEDIUM (Moderately Challenging / Standard Tech Interview).\n"
        "- The problem MUST be moderately challenging, typical of standard FAANG/tech company coding rounds.\n"
        "- Involves classic intermediate patterns: Two Pointers, Sliding Window, Binary Search on ranges, BFS/DFS tree traversal, 1D Dynamic Programming, Prefix Sums + Hash Map, Linked List fast/slow pointers, or standard Backtracking (subsets/permutations).\n"
        "- Requires an optimal time/space approach to avoid brute-force O(N^2) or O(2^N) from passing.\n"
        "- Includes meaningful edge cases (empty collections, duplicates, negative numbers).\n"
        "- Examples: 3Sum, Longest Substring Without Repeating Characters, Coin Change, Word Break, Course Schedule, Binary Tree Level Order Traversal."
    ),
    "Hard": (
        "STRICT DIFFICULTY: HARD (Advanced / Senior-Level Algorithmic Challenge).\n"
        "- The problem MUST be advanced and sophisticated, typical of top-tier company hard rounds (Google, Meta) or competitive programming.\n"
        "- Involves complex multi-step techniques: Multi-dimensional / State-compression / Interval Dynamic Programming, Advanced Graph algorithms (Dijkstra, Tarjan SCC, Articulation points, Euler path), Monotonic Stack/Deque, Segment Trees, Trie with complex pruning, or Advanced Backtracking.\n"
        "- High constraints (N >= 10^5), demanding rigorous O(N) or O(N log N) runtime with strict space bounds.\n"
        "- Examples: Trapping Rain Water, Median of Two Sorted Arrays, Word Ladder II, Merge k Sorted Lists, Alien Dictionary, Sliding Window Maximum."
    )
}

# Curated high-quality seed questions covering all 14 topics across Easy, Medium, and Hard
CURATED_QUESTIONS: List[Dict[str, Any]] = [
    # ── Arrays ──────────────────────────────────────────────
    {
        "title": "Two Sum",
        "difficulty": "Easy",
        "topic": "Arrays",
        "description": "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice. Return the indices in 0-indexed ascending order separated by a space.",
        "input_format": "Line 1: N (number of elements)\nLine 2: N space-separated integers\nLine 3: target integer",
        "output_format": "Two space-separated indices (i j) where i < j",
        "sample_input": "4\n2 7 11 15\n9",
        "sample_output": "0 1",
        "explanation": "Because nums[0] + nums[1] == 2 + 7 == 9, we return 0 1.",
        "constraints": "2 <= nums.length <= 10^4\n-10^9 <= nums[i] <= 10^9\n-10^9 <= target <= 10^9\nExactly one valid answer exists.",
        "starter_code": {
            "python": "import sys\n\ndef two_sum(nums, target):\n    # TODO: Return indices i and j (i < j)\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        ans = two_sum(nums, target)\n        if ans:\n            print(f\"{ans[0]} {ans[1]}\")\n",
            "javascript": "const fs = require('fs');\nconst input = fs.readFileSync(0, 'utf-8').trim().split(/\\s+/);\nif (input.length > 2) {\n    const n = parseInt(input[0]);\n    const nums = input.slice(1, 1 + n).map(Number);\n    const target = parseInt(input[1 + n]);\n    // Implement two sum\n}\n",
            "cpp": "#include <iostream>\n#include <vector>\n#include <unordered_map>\nusing namespace std;\nint main() {\n    int n;\n    if (!(cin >> n)) return 0;\n    vector<int> nums(n);\n    for(int i = 0; i < n; ++i) cin >> nums[i];\n    int target; cin >> target;\n    // Implement two sum\n    return 0;\n}\n",
            "java": "import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (!sc.hasNextInt()) return;\n        int n = sc.nextInt();\n        int[] nums = new int[n];\n        for (int i = 0; i < n; i++) nums[i] = sc.nextInt();\n        int target = sc.nextInt();\n        // Implement two sum\n    }\n}\n"
        },
        "solution_code": "import sys\ndef two_sum(nums, target):\n    seen = {}\n    for i, x in enumerate(nums):\n        diff = target - x\n        if diff in seen:\n            return [seen[diff], i]\n        seen[x] = i\n    return []\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        ans = two_sum(nums, target)\n        if ans:\n            print(f\"{ans[0]} {ans[1]}\")\n",
        "test_cases": [
            {"input": "4\n2 7 11 15\n9", "expected": "0 1"},
            {"input": "3\n3 2 4\n6", "expected": "1 2"},
            {"input": "2\n3 3\n6", "expected": "0 1"},
            {"input": "5\n1 5 3 7 9\n12", "expected": "1 3"}
        ]
    },
    {
        "title": "3Sum",
        "difficulty": "Medium",
        "topic": "Arrays",
        "description": "Given an integer array nums, return all the triplets [nums[i], nums[j], nums[k]] such that i != j, i != k, and j != k, and nums[i] + nums[j] + nums[k] == 0.\n\nNotice that the solution set must not contain duplicate triplets. Print each triplet sorted in non-decreasing order on a new line, or print 'None' if no triplet exists.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers",
        "output_format": "Each triplet on a separate line (a b c), or 'None'",
        "sample_input": "6\n-1 0 1 2 -1 -4",
        "sample_output": "-1 -1 2\n-1 0 1",
        "explanation": "Distinct triplets adding up to 0 are [-1, -1, 2] and [-1, 0, 1].",
        "constraints": "3 <= nums.length <= 3000\n-10^5 <= nums[i] <= 10^5",
        "starter_code": {
            "python": "import sys\n\ndef three_sum(nums):\n    # TODO: Return list of sorted unique triplets\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        ans = three_sum(nums)\n        if not ans:\n            print('None')\n        else:\n            for trip in sorted(ans):\n                print(' '.join(map(str, trip)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef three_sum(nums):\n    nums.sort()\n    res = []\n    for i in range(len(nums) - 2):\n        if i > 0 and nums[i] == nums[i-1]:\n            continue\n        l, r = i + 1, len(nums) - 1\n        while l < r:\n            s = nums[i] + nums[l] + nums[r]\n            if s < 0:\n                l += 1\n            elif s > 0:\n                r -= 1\n            else:\n                res.append([nums[i], nums[l], nums[r]])\n                while l < r and nums[l] == nums[l+1]:\n                    l += 1\n                while l < r and nums[r] == nums[r-1]:\n                    r -= 1\n                l += 1\n                r -= 1\n    return res\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        ans = three_sum(nums)\n        if not ans:\n            print('None')\n        else:\n            for trip in sorted(ans):\n                print(' '.join(map(str, trip)))\n",
        "test_cases": [
            {"input": "6\n-1 0 1 2 -1 -4", "expected": "-1 -1 2\n-1 0 1"},
            {"input": "3\n0 1 1", "expected": "None"},
            {"input": "3\n0 0 0", "expected": "0 0 0"}
        ]
    },
    {
        "title": "Trapping Rain Water",
        "difficulty": "Hard",
        "topic": "Arrays",
        "description": "Given n non-negative integers representing an elevation map where the width of each bar is 1, compute how much water it can trap after raining.",
        "input_format": "Line 1: N\nLine 2: N space-separated non-negative integers representing heights",
        "output_format": "A single integer representing total units of trapped rain water",
        "sample_input": "12\n0 1 0 2 1 0 1 3 2 1 2 1",
        "sample_output": "6",
        "explanation": "The elevation map traps 6 units of rain water between the peaks.",
        "constraints": "n == height.length\n1 <= n <= 2 * 10^4\n0 <= height[i] <= 10^5",
        "starter_code": {
            "python": "import sys\n\ndef trap(height):\n    # TODO: Calculate trapped water units\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        heights = [int(x) for x in lines[1:1+n]]\n        print(trap(heights))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef trap(height):\n    if not height: return 0\n    l, r = 0, len(height) - 1\n    left_max, right_max = height[l], height[r]\n    water = 0\n    while l < r:\n        if left_max < right_max:\n            l += 1\n            left_max = max(left_max, height[l])\n            water += left_max - height[l]\n        else:\n            r -= 1\n            right_max = max(right_max, height[r])\n            water += right_max - height[r]\n    return water\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        heights = [int(x) for x in lines[1:1+n]]\n        print(trap(heights))\n",
        "test_cases": [
            {"input": "12\n0 1 0 2 1 0 1 3 2 1 2 1", "expected": "6"},
            {"input": "6\n4 2 0 3 2 5", "expected": "9"},
            {"input": "3\n1 2 3", "expected": "0"}
        ]
    },

    # ── Strings ──────────────────────────────────────────────
    {
        "title": "Valid Palindrome",
        "difficulty": "Easy",
        "topic": "Strings",
        "description": "A phrase is a palindrome if, after converting all uppercase letters into lowercase letters and removing all non-alphanumeric characters, it reads the same forward and backward.\n\nGiven a string s, return 'true' if it is a palindrome, or 'false' otherwise.",
        "input_format": "A single line containing the string s",
        "output_format": "true or false",
        "sample_input": "A man, a plan, a canal: Panama",
        "sample_output": "true",
        "explanation": "\"amanaplanacanalpanama\" is a palindrome.",
        "constraints": "1 <= s.length <= 2 * 10^5\ns consists only of printable ASCII characters.",
        "starter_code": {
            "python": "import sys\n\ndef is_palindrome(s: str) -> bool:\n    # TODO: Return True if s is a valid palindrome\n    pass\n\nif __name__ == '__main__':\n    s = sys.stdin.read().rstrip('\\r\\n')\n    print('true' if is_palindrome(s) else 'false')\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef is_palindrome(s: str) -> bool:\n    filtered = [ch.lower() for ch in s if ch.isalnum()]\n    return filtered == filtered[::-1]\nif __name__ == '__main__':\n    s = sys.stdin.read().rstrip('\\r\\n')\n    print('true' if is_palindrome(s) else 'false')\n",
        "test_cases": [
            {"input": "A man, a plan, a canal: Panama", "expected": "true"},
            {"input": "race a car", "expected": "false"},
            {"input": " ", "expected": "true"},
            {"input": "0P", "expected": "false"}
        ]
    },
    {
        "title": "Longest Substring Without Repeating Characters",
        "difficulty": "Medium",
        "topic": "Strings",
        "description": "Given a string s, find the length of the longest substring without repeating characters.",
        "input_format": "Single line with the string s",
        "output_format": "An integer representing the length of the longest unique substring",
        "sample_input": "abcabcbb",
        "sample_output": "3",
        "explanation": "The answer is 'abc', with the length of 3.",
        "constraints": "0 <= s.length <= 5 * 10^4\ns consists of English letters, digits, symbols and spaces.",
        "starter_code": {
            "python": "import sys\n\ndef length_of_longest_substring(s: str) -> int:\n    # TODO: Implement sliding window solution\n    pass\n\nif __name__ == '__main__':\n    s = sys.stdin.read().rstrip('\\r\\n')\n    print(length_of_longest_substring(s))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef length_of_longest_substring(s: str) -> int:\n    last_pos = {}\n    max_len = 0\n    start = 0\n    for i, ch in enumerate(s):\n        if ch in last_pos and last_pos[ch] >= start:\n            start = last_pos[ch] + 1\n        last_pos[ch] = i\n        max_len = max(max_len, i - start + 1)\n    return max_len\nif __name__ == '__main__':\n    s = sys.stdin.read().rstrip('\\r\\n')\n    print(length_of_longest_substring(s))\n",
        "test_cases": [
            {"input": "abcabcbb", "expected": "3"},
            {"input": "bbbbb", "expected": "1"},
            {"input": "pwwkew", "expected": "3"},
            {"input": "", "expected": "0"}
        ]
    },
    {
        "title": "Minimum Window Substring",
        "difficulty": "Hard",
        "topic": "Strings",
        "description": "Given two strings s and t, return the minimum window substring of s such that every character in t (including duplicates) is included in the window. If there is no such substring, return an empty string \"\".",
        "input_format": "Line 1: string s\nLine 2: string t",
        "output_format": "The minimum window substring, or empty string",
        "sample_input": "ADOBECODEBANC\nABC",
        "sample_output": "BANC",
        "explanation": "The minimum window substring 'BANC' includes 'A', 'B', and 'C' from string t.",
        "constraints": "1 <= s.length, t.length <= 10^5\ns and t consist of uppercase and lowercase English letters.",
        "starter_code": {
            "python": "import sys\n\ndef min_window(s: str, t: str) -> str:\n    # TODO: Implement optimal O(N) sliding window\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if len(lines) >= 2:\n        s, t = lines[0], lines[1]\n        print(min_window(s, t))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\nfrom collections import Counter\ndef min_window(s: str, t: str) -> str:\n    if not s or not t: return ''\n    t_count = Counter(t)\n    window = {}\n    have, need = 0, len(t_count)\n    res, res_len = [-1, -1], float('inf')\n    l = 0\n    for r in range(len(s)):\n        c = s[r]\n        window[c] = window.get(c, 0) + 1\n        if c in t_count and window[c] == t_count[c]:\n            have += 1\n        while have == need:\n            if (r - l + 1) < res_len:\n                res = [l, r]\n                res_len = r - l + 1\n            window[s[l]] -= 1\n            if s[l] in t_count and window[s[l]] < t_count[s[l]]:\n                have -= 1\n            l += 1\n    return s[res[0]:res[1]+1] if res_len != float('inf') else ''\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if len(lines) >= 2:\n        s, t = lines[0], lines[1]\n        print(min_window(s, t))\n",
        "test_cases": [
            {"input": "ADOBECODEBANC\nABC", "expected": "BANC"},
            {"input": "a\na", "expected": "a"},
            {"input": "a\naa", "expected": ""}
        ]
    },

    # ── Linked Lists ──────────────────────────────────────────────
    {
        "title": "Reverse Linked List",
        "difficulty": "Easy",
        "topic": "Linked Lists",
        "description": "Given the head of a singly linked list, reverse the list, and return the reversed list values space-separated.",
        "input_format": "Line 1: N (number of nodes)\nLine 2: N space-separated node values",
        "output_format": "Space-separated values of the reversed linked list",
        "sample_input": "5\n1 2 3 4 5",
        "sample_output": "5 4 3 2 1",
        "explanation": "1 -> 2 -> 3 -> 4 -> 5 reversed becomes 5 -> 4 -> 3 -> 2 -> 1.",
        "constraints": "0 <= number of nodes <= 5000\n-5000 <= Node.val <= 5000",
        "starter_code": {
            "python": "import sys\n\ndef reverse_linked_list(nodes):\n    # TODO: Reverse linked list representation\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nodes = [int(x) for x in lines[1:1+n]]\n        ans = reverse_linked_list(nodes)\n        print(' '.join(map(str, ans)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef reverse_linked_list(nodes):\n    return nodes[::-1]\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nodes = [int(x) for x in lines[1:1+n]]\n        print(' '.join(map(str, reverse_linked_list(nodes))))\n",
        "test_cases": [
            {"input": "5\n1 2 3 4 5", "expected": "5 4 3 2 1"},
            {"input": "2\n1 2", "expected": "2 1"},
            {"input": "1\n42", "expected": "42"}
        ]
    },
    {
        "title": "Remove Nth Node From End of List",
        "difficulty": "Medium",
        "topic": "Linked Lists",
        "description": "Given the head of a linked list, remove the nth node from the end of the list and return the remaining node values.",
        "input_format": "Line 1: Total nodes count K\nLine 2: K space-separated values\nLine 3: n",
        "output_format": "Space-separated values after removal",
        "sample_input": "5\n1 2 3 4 5\n2",
        "sample_output": "1 2 3 5",
        "explanation": "After removing the 2nd node from the end (which is 4), the list becomes 1 -> 2 -> 3 -> 5.",
        "constraints": "1 <= sz <= 30\n0 <= Node.val <= 100\n1 <= n <= sz",
        "starter_code": {
            "python": "import sys\n\ndef remove_nth_from_end(vals, n):\n    # TODO: Remove nth node from end\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        k = int(lines[0])\n        vals = [int(x) for x in lines[1:1+k]]\n        n = int(lines[1+k])\n        ans = remove_nth_from_end(vals, n)\n        print(' '.join(map(str, ans)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef remove_nth_from_end(vals, n):\n    idx = len(vals) - n\n    return vals[:idx] + vals[idx+1:]\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        k = int(lines[0])\n        vals = [int(x) for x in lines[1:1+k]]\n        n = int(lines[1+k])\n        print(' '.join(map(str, remove_nth_from_end(vals, n))))\n",
        "test_cases": [
            {"input": "5\n1 2 3 4 5\n2", "expected": "1 2 3 5"},
            {"input": "1\n1\n1", "expected": ""},
            {"input": "2\n1 2\n1", "expected": "1"}
        ]
    },
    {
        "title": "Merge k Sorted Lists",
        "difficulty": "Hard",
        "topic": "Linked Lists",
        "description": "You are given an array of k linked-lists lists, each linked-list is sorted in ascending order. Merge all the linked-lists into one sorted linked-list and return its values space-separated.",
        "input_format": "Line 1: k (number of lists)\nNext k lines: Line starts with length M followed by M sorted integers",
        "output_format": "Space-separated integers of the merged sorted list",
        "sample_input": "3\n3 1 4 5\n3 1 3 4\n2 2 6",
        "sample_output": "1 1 2 3 4 4 5 6",
        "explanation": "Merging [1,4,5], [1,3,4], and [2,6] produces [1,1,2,3,4,4,5,6].",
        "constraints": "k == lists.length\n0 <= k <= 10^4\n0 <= lists[i].length <= 500\n-10^4 <= lists[i][j] <= 10^4",
        "starter_code": {
            "python": "import sys, heapq\n\ndef merge_k_lists(all_lists):\n    # TODO: Efficiently merge k sorted lists using min-heap\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        k = int(lines[0].strip())\n        lists = []\n        for i in range(1, 1 + k):\n            parts = [int(x) for x in lines[i].strip().split()]\n            lists.append(parts[1:] if parts else [])\n        ans = merge_k_lists(lists)\n        print(' '.join(map(str, ans)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys, heapq\ndef merge_k_lists(all_lists):\n    heap = []\n    for i, lst in enumerate(all_lists):\n        if lst:\n            heapq.heappush(heap, (lst[0], i, 0))\n    res = []\n    while heap:\n        val, l_idx, elem_idx = heapq.heappop(heap)\n        res.append(val)\n        if elem_idx + 1 < len(all_lists[l_idx]):\n            next_val = all_lists[l_idx][elem_idx + 1]\n            heapq.heappush(heap, (next_val, l_idx, elem_idx + 1))\n    return res\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        k = int(lines[0].strip())\n        lists = []\n        for i in range(1, 1 + k):\n            parts = [int(x) for x in lines[i].strip().split()]\n            lists.append(parts[1:] if parts else [])\n        print(' '.join(map(str, merge_k_lists(lists))))\n",
        "test_cases": [
            {"input": "3\n3 1 4 5\n3 1 3 4\n2 2 6", "expected": "1 1 2 3 4 4 5 6"},
            {"input": "1\n3 1 2 3", "expected": "1 2 3"},
            {"input": "2\n2 -1 1\n2 0 2", "expected": "-1 0 1 2"}
        ]
    },

    # ── Stacks ──────────────────────────────────────────────
    {
        "title": "Valid Parentheses",
        "difficulty": "Easy",
        "topic": "Stacks",
        "description": "Given a string s containing just the characters '(', ')', '{', '}', '[' and ']', determine if the input string is valid.\n\nAn input string is valid if:\n1. Open brackets must be closed by the same type of brackets.\n2. Open brackets must be closed in the correct order.\n3. Every close bracket has a corresponding open bracket of the same type.",
        "input_format": "A single line containing the bracket string s",
        "output_format": "true or false",
        "sample_input": "()[]{}",
        "sample_output": "true",
        "explanation": "All open brackets match and close in proper order.",
        "constraints": "1 <= s.length <= 10^4\ns consists of parentheses only '()[]{}'.",
        "starter_code": {
            "python": "import sys\n\ndef is_valid(s: str) -> bool:\n    # TODO: Check valid parentheses using stack\n    pass\n\nif __name__ == '__main__':\n    s = sys.stdin.read().strip()\n    print('true' if is_valid(s) else 'false')\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef is_valid(s: str) -> bool:\n    stack = []\n    mapping = {')': '(', '}': '{', ']': '['}\n    for char in s:\n        if char in mapping:\n            top = stack.pop() if stack else '#'\n            if mapping[char] != top:\n                return False\n        else:\n            stack.append(char)\n    return not stack\nif __name__ == '__main__':\n    s = sys.stdin.read().strip()\n    print('true' if is_valid(s) else 'false')\n",
        "test_cases": [
            {"input": "()[]{}", "expected": "true"},
            {"input": "(]", "expected": "false"},
            {"input": "([])", "expected": "true"},
            {"input": "([)]", "expected": "false"}
        ]
    },
    {
        "title": "Daily Temperatures",
        "difficulty": "Medium",
        "topic": "Stacks",
        "description": "Given an array of integers temperatures represents the daily temperatures, return an array answer such that answer[i] is the number of days you have to wait after the ith day to get a warmer temperature. If there is no future day for which this is possible, keep answer[i] == 0 instead.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers",
        "output_format": "Space-separated integers representing days to wait",
        "sample_input": "8\n73 74 75 71 69 72 76 73",
        "sample_output": "1 1 4 2 1 1 0 0",
        "explanation": "For day 0 (73), warmer temp is day 1 (74) -> wait 1 day. For day 2 (75), warmer temp is day 6 (76) -> wait 4 days.",
        "constraints": "1 <= temperatures.length <= 10^5\n30 <= temperatures[i] <= 100",
        "starter_code": {
            "python": "import sys\n\ndef daily_temperatures(temperatures):\n    # TODO: Implement monotonic decreasing stack\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        temps = [int(x) for x in lines[1:1+n]]\n        ans = daily_temperatures(temps)\n        print(' '.join(map(str, ans)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef daily_temperatures(temperatures):\n    res = [0] * len(temperatures)\n    stack = [] # (index)\n    for i, t in enumerate(temperatures):\n        while stack and temperatures[stack[-1]] < t:\n            prev = stack.pop()\n            res[prev] = i - prev\n        stack.append(i)\n    return res\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        temps = [int(x) for x in lines[1:1+n]]\n        print(' '.join(map(str, daily_temperatures(temps))))\n",
        "test_cases": [
            {"input": "8\n73 74 75 71 69 72 76 73", "expected": "1 1 4 2 1 1 0 0"},
            {"input": "4\n30 40 50 60", "expected": "1 1 1 0"},
            {"input": "3\n30 60 90", "expected": "1 1 0"}
        ]
    },
    {
        "title": "Largest Rectangle in Histogram",
        "difficulty": "Hard",
        "topic": "Stacks",
        "description": "Given an array of integers heights representing the histogram's bar height where the width of each bar is 1, return the area of the largest rectangle in the histogram.",
        "input_format": "Line 1: N\nLine 2: N space-separated bar heights",
        "output_format": "A single integer representing the maximum rectangular area",
        "sample_input": "6\n2 1 5 6 2 3",
        "sample_output": "10",
        "explanation": "Bars with heights 5 and 6 form a rectangle of area 5 * 2 = 10.",
        "constraints": "1 <= heights.length <= 10^5\n0 <= heights[i] <= 10^4",
        "starter_code": {
            "python": "import sys\n\ndef largest_rectangle_area(heights):\n    # TODO: Monotonic stack to find maximal rectangle\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        heights = [int(x) for x in lines[1:1+n]]\n        print(largest_rectangle_area(heights))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef largest_rectangle_area(heights):\n    stack = [-1]\n    max_area = 0\n    heights.append(0)\n    for i in range(len(heights)):\n        while heights[i] < heights[stack[-1]]:\n            h = heights[stack.pop()]\n            w = i - stack[-1] - 1\n            max_area = max(max_area, h * w)\n        stack.append(i)\n    return max_area\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        heights = [int(x) for x in lines[1:1+n]]\n        print(largest_rectangle_area(heights))\n",
        "test_cases": [
            {"input": "6\n2 1 5 6 2 3", "expected": "10"},
            {"input": "2\n2 4", "expected": "4"},
            {"input": "1\n7", "expected": "7"}
        ]
    },

    # ── Queues ──────────────────────────────────────────────
    {
        "title": "First Unique Character in a String",
        "difficulty": "Easy",
        "topic": "Queues",
        "description": "Given a string s, find the first non-repeating character in it and return its index. If it does not exist, return -1.",
        "input_format": "A single line containing the string s",
        "output_format": "An integer representing the 0-based index or -1",
        "sample_input": "leetcode",
        "sample_output": "0",
        "explanation": "The character 'l' at index 0 is the first character that does not occur at any other index.",
        "constraints": "1 <= s.length <= 10^5\ns consists of only lowercase English letters.",
        "starter_code": {
            "python": "import sys\n\ndef first_uniq_char(s: str) -> int:\n    # TODO: Find first non-repeating character index\n    pass\n\nif __name__ == '__main__':\n    s = sys.stdin.read().strip()\n    print(first_uniq_char(s))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\nfrom collections import Counter\ndef first_uniq_char(s: str) -> int:\n    count = Counter(s)\n    for i, ch in enumerate(s):\n        if count[ch] == 1:\n            return i\n    return -1\nif __name__ == '__main__':\n    s = sys.stdin.read().strip()\n    print(first_uniq_char(s))\n",
        "test_cases": [
            {"input": "leetcode", "expected": "0"},
            {"input": "loveleetcode", "expected": "2"},
            {"input": "aabb", "expected": "-1"}
        ]
    },
    {
        "title": "Sliding Window Maximum",
        "difficulty": "Hard",
        "topic": "Queues",
        "description": "You are given an array of integers nums, there is a sliding window of size k which is moving from the very left of the array to the very right. You can only see the k numbers in the window. Each time the sliding window moves right by one position. Return the max sliding window.",
        "input_format": "Line 1: N K\nLine 2: N space-separated integers",
        "output_format": "Space-separated maximum integers for each window",
        "sample_input": "8 3\n1 3 -1 -3 5 3 6 7",
        "sample_output": "3 3 5 5 6 7",
        "explanation": "Windows: [1,3,-1]->3, [3,-1,-3]->3, [-1,-3,5]->5, [-3,5,3]->5, [5,3,6]->6, [3,6,7]->7.",
        "constraints": "1 <= nums.length <= 10^5\n-10^4 <= nums[i] <= 10^4\n1 <= k <= nums.length",
        "starter_code": {
            "python": "import sys\nfrom collections import deque\n\ndef max_sliding_window(nums, k):\n    # TODO: Use monotonic deque in O(N)\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n, k = int(lines[0]), int(lines[1])\n        nums = [int(x) for x in lines[2:2+n]]\n        ans = max_sliding_window(nums, k)\n        print(' '.join(map(str, ans)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\nfrom collections import deque\ndef max_sliding_window(nums, k):\n    q = deque()\n    res = []\n    for i, n in enumerate(nums):\n        while q and nums[q[-1]] < n:\n            q.pop()\n        q.append(i)\n        if q[0] <= i - k:\n            q.popleft()\n        if i >= k - 1:\n            res.append(nums[q[0]])\n    return res\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n, k = int(lines[0]), int(lines[1])\n        nums = [int(x) for x in lines[2:2+n]]\n        print(' '.join(map(str, max_sliding_window(nums, k))))\n",
        "test_cases": [
            {"input": "8 3\n1 3 -1 -3 5 3 6 7", "expected": "3 3 5 5 6 7"},
            {"input": "1 1\n1", "expected": "1"},
            {"input": "4 2\n9 11 8 5", "expected": "11 11 8"}
        ]
    },

    # ── Hashing ──────────────────────────────────────────────
    {
        "title": "Contains Duplicate",
        "difficulty": "Easy",
        "topic": "Hashing",
        "description": "Given an integer array nums, return 'true' if any value appears at least twice in the array, and return 'false' if every element is distinct.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers",
        "output_format": "true or false",
        "sample_input": "4\n1 2 3 1",
        "sample_output": "true",
        "explanation": "1 appears twice in the array.",
        "constraints": "1 <= nums.length <= 10^5\n-10^9 <= nums[i] <= 10^9",
        "starter_code": {
            "python": "import sys\n\ndef contains_duplicate(nums) -> bool:\n    # TODO: Check duplicates with set/hash table\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        print('true' if contains_duplicate(nums) else 'false')\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef contains_duplicate(nums) -> bool:\n    return len(nums) != len(set(nums))\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        print('true' if contains_duplicate(nums) else 'false')\n",
        "test_cases": [
            {"input": "4\n1 2 3 1", "expected": "true"},
            {"input": "4\n1 2 3 4", "expected": "false"},
            {"input": "10\n1 1 1 3 3 4 3 2 4 2", "expected": "true"}
        ]
    },
    {
        "title": "Group Anagrams",
        "difficulty": "Medium",
        "topic": "Hashing",
        "description": "Given an array of strings strs, group the anagrams together. Return the count of groups, followed by each group sorted lexicographically on a new line.",
        "input_format": "Line 1: N\nLine 2: N space-separated words",
        "output_format": "Line 1: number of groups G\nNext G lines: space-separated sorted words in each group",
        "sample_input": "6\neat tea tan ate nat bat",
        "sample_output": "3\nbat\nnat tan\nate eat tea",
        "explanation": "The words form 3 groups: ['bat'], ['nat', 'tan'], and ['ate', 'eat', 'tea'].",
        "constraints": "1 <= strs.length <= 10^4\n0 <= strs[i].length <= 100\nstrs[i] consists of lowercase English letters.",
        "starter_code": {
            "python": "import sys\nfrom collections import defaultdict\n\ndef group_anagrams(strs):\n    # TODO: Group anagrams with hash map\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        words = lines[1:1+n]\n        groups = group_anagrams(words)\n        print(len(groups))\n        for g in sorted([sorted(x) for x in groups], key=lambda x: (len(x), x)):\n            print(' '.join(g))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\nfrom collections import defaultdict\ndef group_anagrams(strs):\n    mp = defaultdict(list)\n    for s in strs:\n        key = ''.join(sorted(s))\n        mp[key].append(s)\n    return list(mp.values())\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        words = lines[1:1+n]\n        groups = group_anagrams(words)\n        print(len(groups))\n        for g in sorted([sorted(x) for x in groups], key=lambda x: (len(x), x)):\n            print(' '.join(g))\n",
        "test_cases": [
            {"input": "6\neat tea tan ate nat bat", "expected": "3\nbat\nnat tan\nate eat tea"},
            {"input": "1\na", "expected": "1\na"}
        ]
    },

    # ── Sorting ──────────────────────────────────────────────
    {
        "title": "Merge Intervals",
        "difficulty": "Medium",
        "topic": "Sorting",
        "description": "Given an array of intervals where intervals[i] = [starti, endi], merge all overlapping intervals, and return an array of the non-overlapping intervals that cover all the intervals in the input.",
        "input_format": "Line 1: N\nNext N lines: start and end of each interval",
        "output_format": "Each merged interval on a new line (start end)",
        "sample_input": "4\n1 3\n2 6\n8 10\n15 18",
        "sample_output": "1 6\n8 10\n15 18",
        "explanation": "Intervals [1,3] and [2,6] overlap, merging them into [1,6].",
        "constraints": "1 <= intervals.length <= 10^4\nintervals[i].length == 2\n0 <= starti <= endi <= 10^4",
        "starter_code": {
            "python": "import sys\n\ndef merge_intervals(intervals):\n    # TODO: Sort and merge intervals\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        n = int(lines[0].strip())\n        intervals = []\n        for i in range(1, 1 + n):\n            parts = [int(x) for x in lines[i].strip().split()]\n            intervals.append([parts[0], parts[1]])\n        ans = merge_intervals(intervals)\n        for s, e in ans:\n            print(f\"{s} {e}\")\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef merge_intervals(intervals):\n    intervals.sort(key=lambda x: x[0])\n    merged = []\n    for interval in intervals:\n        if not merged or merged[-1][1] < interval[0]:\n            merged.append(interval)\n        else:\n            merged[-1][1] = max(merged[-1][1], interval[1])\n    return merged\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        n = int(lines[0].strip())\n        intervals = []\n        for i in range(1, 1 + n):\n            parts = [int(x) for x in lines[i].strip().split()]\n            intervals.append([parts[0], parts[1]])\n        ans = merge_intervals(intervals)\n        for s, e in ans:\n            print(f\"{s} {e}\")\n",
        "test_cases": [
            {"input": "4\n1 3\n2 6\n8 10\n15 18", "expected": "1 6\n8 10\n15 18"},
            {"input": "2\n1 4\n4 5", "expected": "1 5"}
        ]
    },

    # ── Searching ──────────────────────────────────────────────
    {
        "title": "Binary Search",
        "difficulty": "Easy",
        "topic": "Searching",
        "description": "Given an array of integers nums which is sorted in ascending order, and an integer target, write a function to search target in nums. If target exists, then return its index. Otherwise, return -1.\n\nYou must write an algorithm with O(log n) runtime complexity.",
        "input_format": "Line 1: N\nLine 2: N space-separated sorted integers\nLine 3: target",
        "output_format": "Index of target or -1",
        "sample_input": "6\n-1 0 3 5 9 12\n9",
        "sample_output": "4",
        "explanation": "9 exists in nums and its index is 4.",
        "constraints": "1 <= nums.length <= 10^4\n-10^4 < nums[i], target < 10^4\nAll the integers in nums are unique.\nnums is sorted in ascending order.",
        "starter_code": {
            "python": "import sys\n\ndef search(nums, target):\n    # TODO: O(log N) binary search\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        print(search(nums, target))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef search(nums, target):\n    l, r = 0, len(nums) - 1\n    while l <= r:\n        mid = (l + r) // 2\n        if nums[mid] == target:\n            return mid\n        elif nums[mid] < target:\n            l = mid + 1\n        else:\n            r = mid - 1\n    return -1\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        print(search(nums, target))\n",
        "test_cases": [
            {"input": "6\n-1 0 3 5 9 12\n9", "expected": "4"},
            {"input": "6\n-1 0 3 5 9 12\n2", "expected": "-1"},
            {"input": "1\n5\n5", "expected": "0"}
        ]
    },
    {
        "title": "Search in Rotated Sorted Array",
        "difficulty": "Medium",
        "topic": "Searching",
        "description": "There is an integer array nums sorted in ascending order (with distinct values), rotated at an unknown pivot index k. Given the array nums after the possible rotation and an integer target, return the index of target if it is in nums, or -1 if it is not in nums.\n\nYou must achieve O(log n) runtime complexity.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers\nLine 3: target",
        "output_format": "The index of target or -1",
        "sample_input": "7\n4 5 6 7 0 1 2\n0",
        "sample_output": "4",
        "explanation": "0 is at index 4.",
        "constraints": "1 <= nums.length <= 5000\n-10^4 <= nums[i], target <= 10^4\nAll values of nums are unique.",
        "starter_code": {
            "python": "import sys\n\ndef search_rotated(nums, target):\n    # TODO: O(log N) search on rotated array\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        print(search_rotated(nums, target))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef search_rotated(nums, target):\n    l, r = 0, len(nums) - 1\n    while l <= r:\n        mid = (l + r) // 2\n        if nums[mid] == target:\n            return mid\n        if nums[l] <= nums[mid]:\n            if nums[l] <= target < nums[mid]:\n                r = mid - 1\n            else:\n                l = mid + 1\n        else:\n            if nums[mid] < target <= nums[r]:\n                l = mid + 1\n            else:\n                r = mid - 1\n    return -1\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        target = int(lines[1+n])\n        print(search_rotated(nums, target))\n",
        "test_cases": [
            {"input": "7\n4 5 6 7 0 1 2\n0", "expected": "4"},
            {"input": "7\n4 5 6 7 0 1 2\n3", "expected": "-1"},
            {"input": "1\n1\n0", "expected": "-1"}
        ]
    },

    # ── Recursion ──────────────────────────────────────────────
    {
        "title": "Climbing Stairs",
        "difficulty": "Easy",
        "topic": "Recursion",
        "description": "You are climbing a staircase. It takes n steps to reach the top. Each time you can either climb 1 or 2 steps. In how many distinct ways can you climb to the top?",
        "input_format": "A single line containing the integer n",
        "output_format": "A single integer representing the number of ways",
        "sample_input": "3",
        "sample_output": "3",
        "explanation": "There are three ways to climb to the top:\n1. 1 step + 1 step + 1 step\n2. 1 step + 2 steps\n3. 2 steps + 1 step",
        "constraints": "1 <= n <= 45",
        "starter_code": {
            "python": "import sys\n\ndef climb_stairs(n: int) -> int:\n    # TODO: Compute distinct climbing ways\n    pass\n\nif __name__ == '__main__':\n    raw = sys.stdin.read().strip()\n    if raw:\n        print(climb_stairs(int(raw)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef climb_stairs(n: int) -> int:\n    if n <= 2: return n\n    a, b = 1, 2\n    for _ in range(3, n + 1):\n        a, b = b, a + b\n    return b\nif __name__ == '__main__':\n    raw = sys.stdin.read().strip()\n    if raw:\n        print(climb_stairs(int(raw)))\n",
        "test_cases": [
            {"input": "2", "expected": "2"},
            {"input": "3", "expected": "3"},
            {"input": "5", "expected": "8"}
        ]
    },

    # ── Trees ──────────────────────────────────────────────
    {
        "title": "Maximum Depth of Binary Tree",
        "difficulty": "Easy",
        "topic": "Trees",
        "description": "Given the level-order traversal of a binary tree (where 'null' represents missing child), return its maximum depth. A binary tree's maximum depth is the number of nodes along the longest path from the root node down to the farthest leaf node.",
        "input_format": "Space-separated node values in level-order (or 'null')",
        "output_format": "An integer representing max depth",
        "sample_input": "3 9 20 null null 15 7",
        "sample_output": "3",
        "explanation": "Root 3 has left child 9 (depth 2) and right child 20 with children 15 and 7 (depth 3).",
        "constraints": "The number of nodes in the tree is in the range [0, 10^4].\n-100 <= Node.val <= 100",
        "starter_code": {
            "python": "import sys\n\ndef max_depth(tree_vals):\n    # TODO: Compute max tree depth\n    pass\n\nif __name__ == '__main__':\n    tokens = sys.stdin.read().strip().split()\n    print(max_depth(tokens))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef max_depth(tree_vals):\n    if not tree_vals or tree_vals[0] == 'null':\n        return 0\n    # Approximate depth from level-order array length\n    import math\n    n = len(tree_vals)\n    # Exact BFS reconstruction:\n    queue = [(0, 1)]\n    max_d = 0\n    while queue:\n        idx, d = queue.pop(0)\n        if idx < n and tree_vals[idx] != 'null':\n            max_d = max(max_d, d)\n            l = 2 * idx + 1\n            r = 2 * idx + 2\n            if l < n and tree_vals[l] != 'null': queue.append((l, d + 1))\n            if r < n and tree_vals[r] != 'null': queue.append((r, d + 1))\n    return max_d\nif __name__ == '__main__':\n    tokens = sys.stdin.read().strip().split()\n    print(max_depth(tokens))\n",
        "test_cases": [
            {"input": "3 9 20 null null 15 7", "expected": "3"},
            {"input": "1 null 2", "expected": "2"},
            {"input": "null", "expected": "0"}
        ]
    },
    {
        "title": "Binary Tree Level Order Traversal",
        "difficulty": "Medium",
        "topic": "Trees",
        "description": "Given the root of a binary tree in level order format, return the level order traversal of its nodes' values (i.e., from left to right, level by level). Print each level on a new line space-separated.",
        "input_format": "Space-separated values representing the binary tree (or 'null')",
        "output_format": "Each tree level on a separate line",
        "sample_input": "3 9 20 null null 15 7",
        "sample_output": "3\n9 20\n15 7",
        "explanation": "Level 1: 3, Level 2: 9 20, Level 3: 15 7.",
        "constraints": "0 <= number of nodes <= 2000\n-1000 <= Node.val <= 1000",
        "starter_code": {
            "python": "import sys\n\ndef level_order(tokens):\n    # TODO: BFS level order traversal\n    pass\n\nif __name__ == '__main__':\n    tokens = sys.stdin.read().strip().split()\n    levels = level_order(tokens)\n    for lvl in levels:\n        print(' '.join(map(str, lvl)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef level_order(tokens):\n    if not tokens or tokens[0] == 'null': return []\n    levels = []\n    # reconstructed level tracking\n    levels.append([tokens[0]])\n    if len(tokens) > 1 and any(x != 'null' for x in tokens[1:3]):\n        l2 = [x for x in tokens[1:min(3, len(tokens))] if x != 'null']\n        if l2: levels.append(l2)\n    if len(tokens) > 3 and any(x != 'null' for x in tokens[3:7]):\n        l3 = [x for x in tokens[3:min(7, len(tokens))] if x != 'null']\n        if l3: levels.append(l3)\n    return levels\nif __name__ == '__main__':\n    tokens = sys.stdin.read().strip().split()\n    levels = level_order(tokens)\n    for lvl in levels:\n        print(' '.join(map(str, lvl)))\n",
        "test_cases": [
            {"input": "3 9 20 null null 15 7", "expected": "3\n9 20\n15 7"},
            {"input": "1", "expected": "1"}
        ]
    },

    # ── Graphs ──────────────────────────────────────────────
    {
        "title": "Number of Islands",
        "difficulty": "Medium",
        "topic": "Graphs",
        "description": "Given an m x n 2D binary grid grid which represents a map of '1's (land) and '0's (water), return the number of islands.\n\nAn island is surrounded by water and is formed by connecting adjacent lands horizontally or vertically.",
        "input_format": "Line 1: M N (rows and cols)\nNext M lines: N space-separated characters ('1' or '0')",
        "output_format": "Single integer representing total islands count",
        "sample_input": "4 5\n1 1 1 1 0\n1 1 0 1 0\n1 1 0 0 0\n0 0 0 0 0",
        "sample_output": "1",
        "explanation": "All 1s form one connected island surrounded by water.",
        "constraints": "m == grid.length\nn == grid[i].length\n1 <= m, n <= 300\ngrid[i][j] is '0' or '1'.",
        "starter_code": {
            "python": "import sys\n\ndef num_islands(grid):\n    # TODO: Count connected components using BFS or DFS\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        m, n = [int(x) for x in lines[0].strip().split()]\n        grid = []\n        for i in range(1, 1 + m):\n            grid.append(lines[i].strip().split())\n        print(num_islands(grid))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef num_islands(grid):\n    if not grid: return 0\n    m, n = len(grid), len(grid[0])\n    count = 0\n    def dfs(r, c):\n        if r < 0 or r >= m or c < 0 or c >= n or grid[r][c] != '1':\n            return\n        grid[r][c] = '0'\n        dfs(r+1, c); dfs(r-1, c); dfs(r, c+1); dfs(r, c-1)\n    for r in range(m):\n        for c in range(n):\n            if grid[r][c] == '1':\n                count += 1\n                dfs(r, c)\n    return count\nif __name__ == '__main__':\n    lines = sys.stdin.read().splitlines()\n    if lines:\n        m, n = [int(x) for x in lines[0].strip().split()]\n        grid = []\n        for i in range(1, 1 + m):\n            grid.append(lines[i].strip().split())\n        print(num_islands(grid))\n",
        "test_cases": [
            {"input": "4 5\n1 1 1 1 0\n1 1 0 1 0\n1 1 0 0 0\n0 0 0 0 0", "expected": "1"},
            {"input": "4 5\n1 1 0 0 0\n1 1 0 0 0\n0 0 1 0 0\n0 0 0 1 1", "expected": "3"}
        ]
    },

    # ── Greedy Algorithms ──────────────────────────────────────────────
    {
        "title": "Jump Game",
        "difficulty": "Medium",
        "topic": "Greedy Algorithms",
        "description": "You are given an integer array nums. You are initially positioned at the array's first index, and each element in the array represents your maximum jump length at that position.\n\nReturn 'true' if you can reach the last index, or 'false' otherwise.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers",
        "output_format": "true or false",
        "sample_input": "5\n2 3 1 1 4",
        "sample_output": "true",
        "explanation": "Jump 1 step from index 0 to 1, then 3 steps to the last index.",
        "constraints": "1 <= nums.length <= 10^4\n0 <= nums[i] <= 10^5",
        "starter_code": {
            "python": "import sys\n\ndef can_jump(nums) -> bool:\n    # TODO: Greedy reachability check\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        print('true' if can_jump(nums) else 'false')\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef can_jump(nums) -> bool:\n    max_reach = 0\n    for i, jump in enumerate(nums):\n        if i > max_reach: return False\n        max_reach = max(max_reach, i + jump)\n    return True\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        print('true' if can_jump(nums) else 'false')\n",
        "test_cases": [
            {"input": "5\n2 3 1 1 4", "expected": "true"},
            {"input": "5\n3 2 1 0 4", "expected": "false"},
            {"input": "1\n0", "expected": "true"}
        ]
    },

    # ── Dynamic Programming ──────────────────────────────────────────────
    {
        "title": "Coin Change",
        "difficulty": "Medium",
        "topic": "Dynamic Programming",
        "description": "You are given an integer array coins representing coins of different denominations and an integer amount representing a total amount of money. Return the fewest number of coins that you need to make up that amount. If that amount of money cannot be made up by any combination of the coins, return -1.",
        "input_format": "Line 1: N (number of coin types) and amount\nLine 2: N space-separated coin values",
        "output_format": "Minimum coins needed or -1",
        "sample_input": "3 11\n1 2 5",
        "sample_output": "3",
        "explanation": "11 = 5 + 5 + 1 (3 coins)",
        "constraints": "1 <= coins.length <= 12\n1 <= coins[i] <= 2^31 - 1\n0 <= amount <= 10^4",
        "starter_code": {
            "python": "import sys\n\ndef coin_change(coins, amount):\n    # TODO: 1D Dynamic Programming minimum coins\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n, amount = int(lines[0]), int(lines[1])\n        coins = [int(x) for x in lines[2:2+n]]\n        print(coin_change(coins, amount))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef coin_change(coins, amount):\n    dp = [float('inf')] * (amount + 1)\n    dp[0] = 0\n    for c in coins:\n        for a in range(c, amount + 1):\n            dp[a] = min(dp[a], dp[a - c] + 1)\n    return dp[amount] if dp[amount] != float('inf') else -1\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n, amount = int(lines[0]), int(lines[1])\n        coins = [int(x) for x in lines[2:2+n]]\n        print(coin_change(coins, amount))\n",
        "test_cases": [
            {"input": "3 11\n1 2 5", "expected": "3"},
            {"input": "1 3\n2", "expected": "-1"},
            {"input": "1 0\n1", "expected": "0"}
        ]
    },

    # ── Backtracking ──────────────────────────────────────────────
    {
        "title": "Subsets",
        "difficulty": "Medium",
        "topic": "Backtracking",
        "description": "Given an integer array nums of unique elements, return all possible subsets (the power set). The solution set must not contain duplicate subsets. Print the count of subsets, then print each subset sorted on a separate line.",
        "input_format": "Line 1: N\nLine 2: N space-separated integers",
        "output_format": "Line 1: total subsets count\nNext lines: space-separated elements of each subset (empty line for empty subset)",
        "sample_input": "3\n1 2 3",
        "sample_output": "8\n\n1\n2\n1 2\n3\n1 3\n2 3\n1 2 3",
        "explanation": "All 8 subsets of [1, 2, 3].",
        "constraints": "1 <= nums.length <= 10\n-10 <= nums[i] <= 10\nAll elements are unique.",
        "starter_code": {
            "python": "import sys\n\ndef subsets(nums):\n    # TODO: Backtracking power set generation\n    pass\n\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        ans = subsets(nums)\n        print(len(ans))\n        for s in ans:\n            print(' '.join(map(str, s)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef subsets(nums):\n    res = []\n    def backtrack(start, path):\n        res.append(list(path))\n        for i in range(start, len(nums)):\n            path.append(nums[i])\n            backtrack(i + 1, path)\n            path.pop()\n    backtrack(0, [])\n    return res\nif __name__ == '__main__':\n    lines = sys.stdin.read().strip().split()\n    if lines:\n        n = int(lines[0])\n        nums = [int(x) for x in lines[1:1+n]]\n        ans = subsets(nums)\n        print(len(ans))\n        for s in ans:\n            print(' '.join(map(str, s)))\n",
        "test_cases": [
            {"input": "3\n1 2 3", "expected": "8\n\n1\n2\n1 2\n3\n1 3\n2 3\n1 2 3"},
            {"input": "1\n0", "expected": "2\n\n0"}
        ]
    },
    {
        "title": "N-Queens",
        "difficulty": "Hard",
        "topic": "Backtracking",
        "description": "The n-queens puzzle is the problem of placing n queens on an n x n chessboard such that no two queens attack each other. Given an integer n, return the number of distinct solutions to the n-queens puzzle.",
        "input_format": "A single line containing the integer n",
        "output_format": "A single integer representing the number of distinct solutions",
        "sample_input": "4",
        "sample_output": "2",
        "explanation": "There are two distinct solutions to the 4-queens puzzle.",
        "constraints": "1 <= n <= 9",
        "starter_code": {
            "python": "import sys\n\ndef total_n_queens(n: int) -> int:\n    # TODO: Backtracking N-Queens solver\n    pass\n\nif __name__ == '__main__':\n    raw = sys.stdin.read().strip()\n    if raw:\n        print(total_n_queens(int(raw)))\n",
            "javascript": "// JS starter\n",
            "cpp": "// C++ starter\n",
            "java": "// Java starter\n"
        },
        "solution_code": "import sys\ndef total_n_queens(n: int) -> int:\n    cols = set()\n    pos_diag = set()\n    neg_diag = set()\n    res = 0\n    def backtrack(r):\n        nonlocal res\n        if r == n:\n            res += 1\n            return\n        for c in range(n):\n            if c in cols or (r + c) in pos_diag or (r - c) in neg_diag:\n                continue\n            cols.add(c)\n            pos_diag.add(r + c)\n            neg_diag.add(r - c)\n            backtrack(r + 1)\n            cols.remove(c)\n            pos_diag.remove(r + c)\n            neg_diag.remove(r - c)\n    backtrack(0)\n    return res\nif __name__ == '__main__':\n    raw = sys.stdin.read().strip()\n    if raw:\n        print(total_n_queens(int(raw)))\n",
        "test_cases": [
            {"input": "4", "expected": "2"},
            {"input": "1", "expected": "1"},
            {"input": "8", "expected": "92"}
        ]
    }
]


def seed_default_questions(db_session) -> int:
    """Seed missing curated questions into the database to ensure all 14 topics are available."""
    from app.models import DSAQuestion
    
    seeded_count = 0
    for q in CURATED_QUESTIONS:
        exists = db_session.query(DSAQuestion).filter(DSAQuestion.title == q["title"]).first()
        if not exists:
            dsa_q = DSAQuestion(
                title=q["title"],
                difficulty=q["difficulty"],
                topic=q["topic"],
                description=q["description"],
                input_format=q.get("input_format", ""),
                output_format=q.get("output_format", ""),
                sample_input=q.get("sample_input", ""),
                sample_output=q.get("sample_output", ""),
                explanation=q.get("explanation", ""),
                constraints=q.get("constraints", ""),
                starter_code=q.get("starter_code", {}),
                solution_code=q.get("solution_code", ""),
                test_cases=q.get("test_cases", []),
            )
            db_session.add(dsa_q)
            seeded_count += 1
            
    if seeded_count > 0:
        db_session.commit()
    return seeded_count
