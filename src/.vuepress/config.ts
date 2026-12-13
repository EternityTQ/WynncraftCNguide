import { defineUserConfig } from "vuepress";

import { registerComponentsPlugin } from '@vuepress/plugin-register-components'
import theme from "./theme.js";

export default defineUserConfig({
  base: "/",
  // 旧版新手草稿与废弃任务保留在仓库，不进入站内搜索。旧指南 URL 由新版 redirectFrom 接管。
  pagePatterns: ["**/*.md", "!.vuepress/**", "!node_modules/**", "!quests/废弃/**", "!newbie/**", "!guide/beforegame.md"],

  lang: "zh-CN",
  title: "Wynncraft中文攻略",
  description: "Wynncraft中文攻略",
  
  theme,

  head: [
    // ...

    // 导入相应链接
    ["link", { rel: "preconnect", href: "https://fonts.googleapis.com" }],
    [
      "link",
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossorigin: "" },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Montserrat:wght@400&family=Noto+Sans+SC&display=swap",
        rel: "stylesheet",
      },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Peralta&display=swap",
        rel: "stylesheet",
      },
    ],
    [
      "link",
      {
        href: "https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap",
        rel: "stylesheet",
      },
    ],
  ],

  // 和 PWA 一起启用
  // shouldPrefetch: false,
});
