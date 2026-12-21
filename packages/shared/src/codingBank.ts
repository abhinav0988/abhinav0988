export type Json = null | boolean | number | string | Json[] | { [key:string]: Json };
export type CodingCase = {args:Json[];expected:Json};
export type CodingProblem = {id:string;title:string;category:string;difficulty:"Easy"|"Medium"|"Hard";minutes:number;prompt:string;starter:string;cases:CodingCase[];solution:string;explanation:string};
export const CODING_BANK: CodingProblem[] = [
  {
    "id": "two-sum",
    "title": "Two Sum",
    "category": "Hash Map",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Return the lexicographically smallest pair [i,j] of distinct indices i<j where nums[i]+nums[j] equals target, or [].",
    "starter": "function solve(nums, target) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            2,
            7,
            11,
            15
          ],
          9
        ],
        "expected": [
          0,
          1
        ]
      },
      {
        "args": [
          [
            3,
            3
          ],
          6
        ],
        "expected": [
          0,
          1
        ]
      },
      {
        "args": [
          [
            2,
            4,
            3,
            5
          ],
          7
        ],
        "expected": [
          0,
          3
        ]
      },
      {
        "args": [
          [],
          0
        ],
        "expected": []
      },
      {
        "args": [
          [
            -2,
            4,
            0,
            2
          ],
          0
        ],
        "expected": [
          0,
          3
        ]
      }
    ],
    "solution": "function solve(nums, target) {\n  const first = new Map();\n  let best = [];\n  for(let j=0;j<nums.length;j++){const i=first.get(target-nums[j]);if(i!==undefined && (!best.length||i<best[0]||(i===best[0]&&j<best[1]))) best=[i,j];if(!first.has(nums[j])) first.set(nums[j],j);}\n  return best;\n}",
    "explanation": "Use the earliest index of each value; compare pairs explicitly. O(n) time and O(n) space."
  },
  {
    "id": "count-pairs",
    "title": "Count pairs with target sum",
    "category": "Hash Map",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Count unordered pairs of distinct indices i<j whose sum equals target. Repeated values count separately.",
    "starter": "function solve(nums, target) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            1,
            1,
            1
          ],
          2
        ],
        "expected": 6
      },
      {
        "args": [
          [
            1,
            5,
            7,
            -1,
            5
          ],
          6
        ],
        "expected": 3
      },
      {
        "args": [
          [],
          2
        ],
        "expected": 0
      },
      {
        "args": [
          [
            0,
            0,
            0
          ],
          0
        ],
        "expected": 3
      },
      {
        "args": [
          [
            -2,
            2,
            0,
            0
          ],
          0
        ],
        "expected": 2
      }
    ],
    "solution": "function solve(nums, target) {\n  const freq=new Map();let n=0;for(const x of nums){n+=freq.get(target-x)||0;freq.set(x,(freq.get(x)||0)+1);}return n;\n}",
    "explanation": "Count complements seen before inserting the current number. O(n) time."
  },
  {
    "id": "triplets-difference",
    "title": "Count triplets within difference d",
    "category": "Two Pointers",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Count unordered triples of distinct indices whose largest value minus smallest value is <= d. d is nonnegative.",
    "starter": "function solve(nums, d) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            2,
            3,
            4,
            5
          ],
          2
        ],
        "expected": 3
      },
      {
        "args": [
          [
            2,
            2,
            2,
            2
          ],
          0
        ],
        "expected": 4
      },
      {
        "args": [
          [
            1,
            5,
            10
          ],
          2
        ],
        "expected": 0
      },
      {
        "args": [
          [
            5,
            3,
            1,
            2
          ],
          3
        ],
        "expected": 2
      },
      {
        "args": [
          [],
          2
        ],
        "expected": 0
      }
    ],
    "solution": "function solve(nums, d) {\n  const a=[...nums].sort((a,b)=>a-b);let l=0,ans=0;for(let r=0;r<a.length;r++){while(a[r]-a[l]>d)l++;const n=r-l;ans+=n*(n-1)/2;}return ans;\n}",
    "explanation": "Sort, move the left pointer, and choose two earlier values for each right endpoint. O(n log n)."
  },
  {
    "id": "triplet-divisible",
    "title": "Maximum divisible triplet sum",
    "category": "Dynamic Programming",
    "difficulty": "Medium",
    "minutes": 30,
    "prompt": "Choose exactly three distinct indices. Return the largest sum divisible by positive integer d, or null if no triple qualifies.",
    "starter": "function solve(nums, d) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            8,
            7,
            6,
            3,
            2
          ],
          2
        ],
        "expected": 18
      },
      {
        "args": [
          [
            1,
            1,
            1
          ],
          2
        ],
        "expected": null
      },
      {
        "args": [
          [
            -4,
            -2,
            -2
          ],
          2
        ],
        "expected": -8
      },
      {
        "args": [
          [
            4,
            4,
            4,
            9
          ],
          3
        ],
        "expected": 12
      },
      {
        "args": [
          [
            1,
            2
          ],
          3
        ],
        "expected": null
      }
    ],
    "solution": "function solve(nums, d) {\n  const dp=Array.from({length:4},()=>new Map());dp[0].set(0,0);for(const x of nums)for(let k=3;k>=1;k--)for(const s of dp[k-1].values()){const t=s+x,r=((t%d)+d)%d;dp[k].set(r,Math.max(dp[k].get(r)??-Infinity,t));}return dp[3].get(0)??null;\n}",
    "explanation": "Keep the largest sum for each count and remainder, updating counts in descending order. O(n*d) worst case."
  },
  {
    "id": "sort-colors",
    "title": "Sort 0, 1 and 2",
    "category": "Two Pointers",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Return nums sorted ascending. Values are only 0, 1, 2. Use linear time.",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            2,
            2,
            1,
            0,
            0,
            1,
            2
          ]
        ],
        "expected": [
          0,
          0,
          1,
          1,
          2,
          2,
          2
        ]
      },
      {
        "args": [
          []
        ],
        "expected": []
      },
      {
        "args": [
          [
            2,
            0,
            1
          ]
        ],
        "expected": [
          0,
          1,
          2
        ]
      },
      {
        "args": [
          [
            1,
            1
          ]
        ],
        "expected": [
          1,
          1
        ]
      },
      {
        "args": [
          [
            0,
            2,
            0
          ]
        ],
        "expected": [
          0,
          0,
          2
        ]
      }
    ],
    "solution": "function solve(nums) {\n  let l=0,i=0,r=nums.length-1;while(i<=r){if(nums[i]===0){[nums[l],nums[i]]=[nums[i],nums[l]];l++;i++;}else if(nums[i]===2){[nums[r],nums[i]]=[nums[i],nums[r]];r--;}else i++;}return nums;\n}",
    "explanation": "Dutch national flag. O(n) time, O(1) extra space."
  },
  {
    "id": "stock-profit",
    "title": "Best single buy and sell",
    "category": "Arrays",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Return maximum profit from one buy followed by one sell, or 0 if no profit.",
    "starter": "function solve(prices) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            7,
            1,
            5,
            3,
            6,
            4
          ]
        ],
        "expected": 5
      },
      {
        "args": [
          [
            7,
            6,
            4,
            3,
            1
          ]
        ],
        "expected": 0
      },
      {
        "args": [
          []
        ],
        "expected": 0
      },
      {
        "args": [
          [
            2,
            4,
            1
          ]
        ],
        "expected": 2
      },
      {
        "args": [
          [
            1
          ]
        ],
        "expected": 0
      }
    ],
    "solution": "function solve(prices) {\n  let min=Infinity,profit=0;for(const x of prices){min=Math.min(min,x);profit=Math.max(profit,x-min);}return profit;\n}",
    "explanation": "Track the minimum previous price and maximum gain. O(n)."
  },
  {
    "id": "longest-consecutive",
    "title": "Longest consecutive sequence",
    "category": "Hash Map",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Return the length of the longest consecutive integer sequence, regardless of original order.",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            100,
            4,
            200,
            1,
            3,
            2
          ]
        ],
        "expected": 4
      },
      {
        "args": [
          [
            0,
            3,
            7,
            2,
            5,
            8,
            4,
            6,
            0,
            1
          ]
        ],
        "expected": 9
      },
      {
        "args": [
          []
        ],
        "expected": 0
      },
      {
        "args": [
          [
            1,
            2,
            2,
            3
          ]
        ],
        "expected": 3
      },
      {
        "args": [
          [
            -3,
            -2,
            -1,
            5
          ]
        ],
        "expected": 3
      }
    ],
    "solution": "function solve(nums) {\n  const s=new Set(nums);let best=0;for(const x of s){if(s.has(x-1))continue;let y=x;while(s.has(y))y++;best=Math.max(best,y-x);}return best;\n}",
    "explanation": "Only expand at a sequence start. O(n) expected time."
  },
  {
    "id": "max-subarray",
    "title": "Maximum subarray sum",
    "category": "Arrays",
    "difficulty": "Medium",
    "minutes": 20,
    "prompt": "Return the largest sum of a nonempty contiguous subarray. For empty input return 0.",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            -2,
            1,
            -3,
            4,
            -1,
            2,
            1,
            -5,
            4
          ]
        ],
        "expected": 6
      },
      {
        "args": [
          [
            -5,
            -1,
            -7
          ]
        ],
        "expected": -1
      },
      {
        "args": [
          []
        ],
        "expected": 0
      },
      {
        "args": [
          [
            5
          ]
        ],
        "expected": 5
      },
      {
        "args": [
          [
            1,
            2,
            3
          ]
        ],
        "expected": 6
      }
    ],
    "solution": "function solve(nums) {\n  if(!nums.length)return 0;let cur=nums[0],best=cur;for(let i=1;i<nums.length;i++){cur=Math.max(nums[i],cur+nums[i]);best=Math.max(best,cur);}return best;\n}",
    "explanation": "Kadane: best sum ending at current index, then global maximum."
  },
  {
    "id": "longest-unique",
    "title": "Longest substring without repeats",
    "category": "Sliding Window",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Return length of longest substring without repeated characters. Input contains ASCII characters.",
    "starter": "function solve(s) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          "abcabcbb"
        ],
        "expected": 3
      },
      {
        "args": [
          "bbbbb"
        ],
        "expected": 1
      },
      {
        "args": [
          "pwwkew"
        ],
        "expected": 3
      },
      {
        "args": [
          ""
        ],
        "expected": 0
      },
      {
        "args": [
          "abba"
        ],
        "expected": 2
      }
    ],
    "solution": "function solve(s) {\n  const last=new Map();let l=0,best=0;for(let r=0;r<s.length;r++){l=Math.max(l,(last.get(s[r])??-1)+1);last.set(s[r],r);best=Math.max(best,r-l+1);}return best;\n}",
    "explanation": "Move left past the most recent duplicate. O(n)."
  },
  {
    "id": "subarray-count",
    "title": "Count subarrays equal to k",
    "category": "Prefix Sum",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Count nonempty contiguous subarrays whose sum equals k; negative integers are allowed.",
    "starter": "function solve(nums, k) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            1,
            1
          ],
          2
        ],
        "expected": 2
      },
      {
        "args": [
          [
            1,
            2,
            3
          ],
          3
        ],
        "expected": 2
      },
      {
        "args": [
          [
            1,
            -1,
            0
          ],
          0
        ],
        "expected": 3
      },
      {
        "args": [
          [],
          0
        ],
        "expected": 0
      },
      {
        "args": [
          [
            0,
            0
          ],
          0
        ],
        "expected": 3
      }
    ],
    "solution": "function solve(nums, k) {\n  const f=new Map([[0,1]]);let s=0,n=0;for(const x of nums){s+=x;n+=f.get(s-k)||0;f.set(s,(f.get(s)||0)+1);}return n;\n}",
    "explanation": "Prefix sum frequency; sliding window does not work for arbitrary negative values."
  },
  {
    "id": "valid-parentheses",
    "title": "Balanced brackets",
    "category": "Stack",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Return whether a string containing only (), [], {} is correctly balanced.",
    "starter": "function solve(s) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          "()[]{}"
        ],
        "expected": true
      },
      {
        "args": [
          "([)]"
        ],
        "expected": false
      },
      {
        "args": [
          ""
        ],
        "expected": true
      },
      {
        "args": [
          "{[]}"
        ],
        "expected": true
      },
      {
        "args": [
          "("
        ],
        "expected": false
      }
    ],
    "solution": "function solve(s) {\n  const stack=[];const map={')':'(',']':'[','}':'{'};for(const c of s){if(map[c]){if(stack.pop()!==map[c])return false;}else stack.push(c);}return stack.length===0;\n}",
    "explanation": "Push openers; each closer must match the latest opener. O(n)."
  },
  {
    "id": "next-greater",
    "title": "Next greater element to the right",
    "category": "Stack",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "For every index return the first strictly greater value to its right, or -1 if none.",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            2,
            1,
            2,
            4,
            3
          ]
        ],
        "expected": [
          4,
          2,
          4,
          -1,
          -1
        ]
      },
      {
        "args": [
          [
            3,
            2,
            1
          ]
        ],
        "expected": [
          -1,
          -1,
          -1
        ]
      },
      {
        "args": [
          []
        ],
        "expected": []
      },
      {
        "args": [
          [
            2,
            2,
            3
          ]
        ],
        "expected": [
          3,
          3,
          -1
        ]
      },
      {
        "args": [
          [
            -2,
            -1
          ]
        ],
        "expected": [
          -1,
          -1
        ]
      }
    ],
    "solution": "function solve(nums) {\n  const out=Array(nums.length).fill(-1),st=[];for(let i=0;i<nums.length;i++){while(st.length&&nums[st.at(-1)]<nums[i])out[st.pop()]=nums[i];st.push(i);}return out;\n}",
    "explanation": "Maintain indices in a decreasing stack. Each is pushed/popped at most once."
  },
  {
    "id": "lower-bound",
    "title": "First index greater than or equal",
    "category": "Binary Search",
    "difficulty": "Easy",
    "minutes": 15,
    "prompt": "Given sorted nums, return the first index with value >= target, or nums.length if none.",
    "starter": "function solve(nums, target) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            2,
            2,
            4
          ],
          2
        ],
        "expected": 1
      },
      {
        "args": [
          [
            1,
            2,
            4
          ],
          3
        ],
        "expected": 2
      },
      {
        "args": [
          [],
          3
        ],
        "expected": 0
      },
      {
        "args": [
          [
            2,
            3
          ],
          1
        ],
        "expected": 0
      },
      {
        "args": [
          [
            1,
            2
          ],
          9
        ],
        "expected": 2
      }
    ],
    "solution": "function solve(nums, target) {\n  let l=0,r=nums.length;while(l<r){const m=l+Math.floor((r-l)/2);if(nums[m]<target)l=m+1;else r=m;}return l;\n}",
    "explanation": "Keep a half-open search interval. O(log n)."
  },
  {
    "id": "rotated-search",
    "title": "Search rotated sorted array",
    "category": "Binary Search",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Sorted distinct integers were rotated. Return index of target, or -1.",
    "starter": "function solve(nums, target) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            4,
            5,
            6,
            7,
            0,
            1,
            2
          ],
          0
        ],
        "expected": 4
      },
      {
        "args": [
          [
            4,
            5,
            6,
            7,
            0,
            1,
            2
          ],
          3
        ],
        "expected": -1
      },
      {
        "args": [
          [],
          1
        ],
        "expected": -1
      },
      {
        "args": [
          [
            1
          ],
          1
        ],
        "expected": 0
      },
      {
        "args": [
          [
            3,
            1
          ],
          1
        ],
        "expected": 1
      }
    ],
    "solution": "function solve(nums, target) {\n  let l=0,r=nums.length-1;while(l<=r){const m=Math.floor((l+r)/2);if(nums[m]===target)return m;if(nums[l]<=nums[m]){if(nums[l]<=target&&target<nums[m])r=m-1;else l=m+1;}else{if(nums[m]<target&&target<=nums[r])l=m+1;else r=m-1;}}return -1;\n}",
    "explanation": "At least one half is sorted. Decide which half contains target."
  },
  {
    "id": "merge-intervals",
    "title": "Merge overlapping intervals",
    "category": "Sorting",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Return intervals sorted by start with overlaps or touching boundaries merged.",
    "starter": "function solve(intervals) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            [
              1,
              3
            ],
            [
              2,
              6
            ],
            [
              8,
              10
            ],
            [
              15,
              18
            ]
          ]
        ],
        "expected": [
          [
            1,
            6
          ],
          [
            8,
            10
          ],
          [
            15,
            18
          ]
        ]
      },
      {
        "args": [
          [
            [
              1,
              4
            ],
            [
              4,
              5
            ]
          ]
        ],
        "expected": [
          [
            1,
            5
          ]
        ]
      },
      {
        "args": [
          []
        ],
        "expected": []
      },
      {
        "args": [
          [
            [
              5,
              6
            ],
            [
              1,
              2
            ],
            [
              2,
              5
            ]
          ]
        ],
        "expected": [
          [
            1,
            6
          ]
        ]
      },
      {
        "args": [
          [
            [
              1,
              10
            ],
            [
              2,
              3
            ]
          ]
        ],
        "expected": [
          [
            1,
            10
          ]
        ]
      }
    ],
    "solution": "function solve(intervals) {\n  const a=intervals.map(x=>[...x]).sort((x,y)=>x[0]-y[0]);const out=[];for(const x of a){const last=out.at(-1);if(last&&x[0]<=last[1])last[1]=Math.max(last[1],x[1]);else out.push(x);}return out;\n}",
    "explanation": "Sort by start and merge the active interval. O(n log n)."
  },
  {
    "id": "product-except-self",
    "title": "Product except self",
    "category": "Prefix Sum",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Return products of every other value for each index. No division. Empty input returns [].",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            2,
            3,
            4
          ]
        ],
        "expected": [
          24,
          12,
          8,
          6
        ]
      },
      {
        "args": [
          [
            0,
            1,
            2
          ]
        ],
        "expected": [
          2,
          0,
          0
        ]
      },
      {
        "args": [
          [
            0,
            0,
            1
          ]
        ],
        "expected": [
          0,
          0,
          0
        ]
      },
      {
        "args": [
          []
        ],
        "expected": []
      },
      {
        "args": [
          [
            -1,
            2,
            -3
          ]
        ],
        "expected": [
          -6,
          3,
          -2
        ]
      }
    ],
    "solution": "function solve(nums) {\n  const out=Array(nums.length);let p=1;for(let i=0;i<nums.length;i++){out[i]=p;p*=nums[i];}p=1;for(let i=nums.length-1;i>=0;i--){out[i]*=p;p*=nums[i];}return out;\n}",
    "explanation": "Prefix product then suffix product. O(n), constant extra space besides output."
  },
  {
    "id": "islands",
    "title": "Number of islands",
    "category": "Graph",
    "difficulty": "Medium",
    "minutes": 30,
    "prompt": "Count connected components of 1s in a rectangular 0/1 grid, using four-direction adjacency.",
    "starter": "function solve(grid) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            [
              1,
              1,
              0
            ],
            [
              0,
              1,
              0
            ],
            [
              1,
              0,
              1
            ]
          ]
        ],
        "expected": 3
      },
      {
        "args": [
          [
            [
              1,
              0
            ],
            [
              0,
              1
            ]
          ]
        ],
        "expected": 2
      },
      {
        "args": [
          []
        ],
        "expected": 0
      },
      {
        "args": [
          [
            [
              0,
              0
            ]
          ]
        ],
        "expected": 0
      },
      {
        "args": [
          [
            [
              1,
              1,
              1
            ]
          ]
        ],
        "expected": 1
      }
    ],
    "solution": "function solve(grid) {\n  const h=grid.length,w=grid[0]?.length??0;let count=0;for(let r=0;r<h;r++)for(let c=0;c<w;c++){if(!grid[r][c])continue;count++;const q=[[r,c]];grid[r][c]=0;for(let i=0;i<q.length;i++){const [x,y]=q[i];for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const a=x+dx,b=y+dy;if(a>=0&&a<h&&b>=0&&b<w&&grid[a][b]){grid[a][b]=0;q.push([a,b]);}}}}return count;\n}",
    "explanation": "Flood-fill once per unvisited land cell. O(rows*columns)."
  },
  {
    "id": "shortest-path",
    "title": "Shortest unweighted graph path",
    "category": "Graph",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Undirected graph with vertices 0..n-1. Return minimum edge count from start to end or -1 if unreachable.",
    "starter": "function solve(n, edges, start, end) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          5,
          [
            [
              0,
              1
            ],
            [
              1,
              2
            ],
            [
              0,
              3
            ],
            [
              3,
              4
            ],
            [
              4,
              2
            ]
          ],
          0,
          2
        ],
        "expected": 2
      },
      {
        "args": [
          3,
          [
            [
              0,
              1
            ]
          ],
          0,
          2
        ],
        "expected": -1
      },
      {
        "args": [
          1,
          [],
          0,
          0
        ],
        "expected": 0
      },
      {
        "args": [
          4,
          [
            [
              0,
              1
            ],
            [
              1,
              2
            ],
            [
              2,
              3
            ]
          ],
          3,
          0
        ],
        "expected": 3
      },
      {
        "args": [
          2,
          [],
          0,
          1
        ],
        "expected": -1
      }
    ],
    "solution": "function solve(n, edges, start, end) {\n  const adj=Array.from({length:n},()=>[]);for(const [a,b] of edges){adj[a].push(b);adj[b].push(a);}const dist=Array(n).fill(-1),q=[start];dist[start]=0;for(let i=0;i<q.length;i++){const x=q[i];if(x===end)return dist[x];for(const y of adj[x])if(dist[y]===-1){dist[y]=dist[x]+1;q.push(y);}}return -1;\n}",
    "explanation": "Breadth-first search yields shortest edge count in unweighted graphs."
  },
  {
    "id": "coin-change",
    "title": "Minimum coin change",
    "category": "Dynamic Programming",
    "difficulty": "Medium",
    "minutes": 30,
    "prompt": "Unlimited use of each positive coin denomination. Return minimum count for amount or -1 if impossible.",
    "starter": "function solve(coins, amount) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            2,
            5
          ],
          11
        ],
        "expected": 3
      },
      {
        "args": [
          [
            2
          ],
          3
        ],
        "expected": -1
      },
      {
        "args": [
          [
            1
          ],
          0
        ],
        "expected": 0
      },
      {
        "args": [
          [
            2,
            5
          ],
          10
        ],
        "expected": 2
      },
      {
        "args": [
          [],
          4
        ],
        "expected": -1
      }
    ],
    "solution": "function solve(coins, amount) {\n  const dp=Array(amount+1).fill(Infinity);dp[0]=0;for(let x=1;x<=amount;x++)for(const c of coins)if(c<=x)dp[x]=Math.min(dp[x],dp[x-c]+1);return Number.isFinite(dp[amount])?dp[amount]:-1;\n}",
    "explanation": "Bottom-up DP by amount. O(amount * coins.length)."
  },
  {
    "id": "house-robber",
    "title": "Maximum nonadjacent sum",
    "category": "Dynamic Programming",
    "difficulty": "Medium",
    "minutes": 20,
    "prompt": "Choose nonadjacent nonnegative values with maximum sum. Empty input returns 0.",
    "starter": "function solve(nums) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            2,
            3,
            1
          ]
        ],
        "expected": 4
      },
      {
        "args": [
          [
            2,
            7,
            9,
            3,
            1
          ]
        ],
        "expected": 12
      },
      {
        "args": [
          []
        ],
        "expected": 0
      },
      {
        "args": [
          [
            5
          ]
        ],
        "expected": 5
      },
      {
        "args": [
          [
            2,
            1,
            1,
            2
          ]
        ],
        "expected": 4
      }
    ],
    "solution": "function solve(nums) {\n  let prev=0,cur=0;for(const x of nums){const next=Math.max(cur,prev+x);prev=cur;cur=next;}return cur;\n}",
    "explanation": "At each item choose skipping it or adding it to the result two positions back."
  },
  {
    "id": "top-k",
    "title": "Top k frequent values",
    "category": "Sorting",
    "difficulty": "Medium",
    "minutes": 25,
    "prompt": "Return k most frequent distinct numbers, ordered by frequency descending and numeric value ascending on ties. If k exceeds distinct count return all.",
    "starter": "function solve(nums, k) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          [
            1,
            1,
            1,
            2,
            2,
            3
          ],
          2
        ],
        "expected": [
          1,
          2
        ]
      },
      {
        "args": [
          [
            4,
            3,
            2,
            1
          ],
          2
        ],
        "expected": [
          1,
          2
        ]
      },
      {
        "args": [
          [],
          1
        ],
        "expected": []
      },
      {
        "args": [
          [
            1,
            1,
            2
          ],
          0
        ],
        "expected": []
      },
      {
        "args": [
          [
            -2,
            -1,
            -1,
            -2
          ],
          3
        ],
        "expected": [
          -2,
          -1
        ]
      }
    ],
    "solution": "function solve(nums, k) {\n  const f=new Map();for(const x of nums)f.set(x,(f.get(x)||0)+1);return [...f].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,k).map(x=>x[0]);\n}",
    "explanation": "Frequency map with deterministic tie-breaking. Sorting O(u log u)."
  },
  {
    "id": "lru-cache",
    "title": "Simulate LRU cache",
    "category": "Hash Map",
    "difficulty": "Hard",
    "minutes": 35,
    "prompt": "Operations are [\"put\",key,value] or [\"get\",key]. Return get results, using -1 for miss. Evict least recently used key when full. Gets and updates refresh recency.",
    "starter": "function solve(capacity, operations) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          2,
          [
            [
              "put",
              1,
              1
            ],
            [
              "put",
              2,
              2
            ],
            [
              "get",
              1
            ],
            [
              "put",
              3,
              3
            ],
            [
              "get",
              2
            ],
            [
              "get",
              3
            ]
          ]
        ],
        "expected": [
          1,
          -1,
          3
        ]
      },
      {
        "args": [
          0,
          [
            [
              "put",
              1,
              1
            ],
            [
              "get",
              1
            ]
          ]
        ],
        "expected": [
          -1
        ]
      },
      {
        "args": [
          1,
          [
            [
              "get",
              2
            ],
            [
              "put",
              2,
              5
            ],
            [
              "get",
              2
            ]
          ]
        ],
        "expected": [
          -1,
          5
        ]
      },
      {
        "args": [
          2,
          [
            [
              "put",
              1,
              1
            ],
            [
              "put",
              2,
              2
            ],
            [
              "put",
              1,
              9
            ],
            [
              "put",
              3,
              3
            ],
            [
              "get",
              1
            ],
            [
              "get",
              2
            ]
          ]
        ],
        "expected": [
          9,
          -1
        ]
      },
      {
        "args": [
          2,
          []
        ],
        "expected": []
      }
    ],
    "solution": "function solve(capacity, operations) {\n  const m=new Map(),out=[];for(const [op,k,v] of operations){if(op===\"get\"){if(!m.has(k)){out.push(-1);continue;}const x=m.get(k);m.delete(k);m.set(k,x);out.push(x);}else{if(capacity===0)continue;m.delete(k);m.set(k,v);if(m.size>capacity)m.delete(m.keys().next().value);}}return out;\n}",
    "explanation": "JavaScript Map preserves insertion order; reinsert hits to refresh recency."
  },
  {
    "id": "minimum-window",
    "title": "Minimum containing substring",
    "category": "Sliding Window",
    "difficulty": "Hard",
    "minutes": 35,
    "prompt": "Return shortest substring of s containing every character of t with its multiplicity. Return \"\" if no match or t is empty. Break equal-length ties by earliest occurrence. ASCII input.",
    "starter": "function solve(s, t) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          "ADOBECODEBANC",
          "ABC"
        ],
        "expected": "BANC"
      },
      {
        "args": [
          "a",
          "aa"
        ],
        "expected": ""
      },
      {
        "args": [
          "aaa",
          "aa"
        ],
        "expected": "aa"
      },
      {
        "args": [
          "abc",
          ""
        ],
        "expected": ""
      },
      {
        "args": [
          "abxba",
          "ab"
        ],
        "expected": "ab"
      }
    ],
    "solution": "function solve(s, t) {\n  if(!t)return \"\";const need=new Map(),have=new Map();for(const c of t)need.set(c,(need.get(c)||0)+1);let missing=t.length,l=0,best=Infinity,start=0;for(let r=0;r<s.length;r++){const x=s[r];if((have.get(x)||0)<(need.get(x)||0))missing--;have.set(x,(have.get(x)||0)+1);while(missing===0){if(r-l+1<best){best=r-l+1;start=l;}const y=s[l++];have.set(y,have.get(y)-1);if(have.get(y)<(need.get(y)||0))missing++;}}return Number.isFinite(best)?s.slice(start,start+best):\"\";\n}",
    "explanation": "Expand until all required characters exist, shrink while valid. O(n+m)."
  },
  {
    "id": "coupon-validation",
    "title": "Coupon eligibility and discount",
    "category": "API Logic",
    "difficulty": "Medium",
    "minutes": 30,
    "prompt": "All times are integer milliseconds and amounts are integer minor currency units. Return {valid:false,discount:0} if inactive, now<start or now>=end, order currency mismatch, subtotal below min, or used>=limit. Otherwise fixed discount capped at subtotal and maxDiscount; return {valid:true,discount}.",
    "starter": "function solve(order, coupon, now) {\n  // Write your solution here\n}",
    "cases": [
      {
        "args": [
          {
            "subtotal": 1000,
            "currency": "INR"
          },
          {
            "active": true,
            "start": 10,
            "end": 20,
            "currency": "INR",
            "min": 500,
            "used": 0,
            "limit": 2,
            "value": 300,
            "maxDiscount": 200
          },
          10
        ],
        "expected": {
          "valid": true,
          "discount": 200
        }
      },
      {
        "args": [
          {
            "subtotal": 1000,
            "currency": "INR"
          },
          {
            "active": true,
            "start": 10,
            "end": 20,
            "currency": "INR",
            "min": 500,
            "used": 0,
            "limit": 2,
            "value": 300,
            "maxDiscount": 200
          },
          20
        ],
        "expected": {
          "valid": false,
          "discount": 0
        }
      },
      {
        "args": [
          {
            "subtotal": 100,
            "currency": "INR"
          },
          {
            "active": true,
            "start": 0,
            "end": 20,
            "currency": "INR",
            "min": 0,
            "used": 0,
            "limit": 2,
            "value": 300,
            "maxDiscount": 200
          },
          1
        ],
        "expected": {
          "valid": true,
          "discount": 100
        }
      },
      {
        "args": [
          {
            "subtotal": 500,
            "currency": "USD"
          },
          {
            "active": true,
            "start": 0,
            "end": 9,
            "currency": "INR",
            "min": 500,
            "used": 0,
            "limit": 2,
            "value": 100,
            "maxDiscount": 200
          },
          1
        ],
        "expected": {
          "valid": false,
          "discount": 0
        }
      },
      {
        "args": [
          {
            "subtotal": 500,
            "currency": "INR"
          },
          {
            "active": true,
            "start": 0,
            "end": 9,
            "currency": "INR",
            "min": 500,
            "used": 2,
            "limit": 2,
            "value": 100,
            "maxDiscount": 200
          },
          1
        ],
        "expected": {
          "valid": false,
          "discount": 0
        }
      }
    ],
    "solution": "function solve(order, coupon, now) {\n  if(!coupon.active||now<coupon.start||now>=coupon.end||order.currency!==coupon.currency||order.subtotal<coupon.min||coupon.used>=coupon.limit)return {valid:false,discount:0};return {valid:true,discount:Math.min(order.subtotal,coupon.value,coupon.maxDiscount)};\n}",
    "explanation": "Validate the half-open time window and business rules before calculating a discount. Actual production redemption requires atomic usage reservation and server-authoritative data."
  }
];
export const CODING_ASSESSMENTS = [{id:"backend-screen",title:"Backend coding screen",minutes:60,problemIds:["triplet-divisible","coupon-validation"]},{id:"dsa-screen",title:"DSA coding screen",minutes:55,problemIds:["subarray-count","shortest-path"]},{id:"advanced-screen",title:"Advanced coding screen",minutes:70,problemIds:["lru-cache","minimum-window"]}] as const;
