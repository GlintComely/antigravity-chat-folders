// Shared ChatGPT-style folder palette and 30 crisp outline icons.
// Used by both the Sidecar Web UI (served at /icons.js) and the CDP native right-click menu.

export const FOLDER_COLORS = Object.freeze([
  '#1f2937', // 墨黑
  '#ef4444', // 珊瑚红
  '#c2410c', // 焦糖橙
  '#9a6b00', // 琥珀金
  '#0f7b3a', // 森绿
  '#0077f0', // 天空蓝
  '#7c3aed', // 薰衣紫
  '#c44d82', // 玫瑰粉
]);

export const FOLDER_ICONS = Object.freeze([
  { id: 'folder', label: '文件夹', kw: 'folder file 文件夹 分类', paths: ['M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z'] },
  { id: 'coin', label: '理财', kw: 'money finance coin dollar budget 理财 钱 财务', paths: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M14.5 9.2c-.3-1.1-1.3-1.7-2.5-1.7-1.4 0-2.5.7-2.5 1.8 0 1 .7 1.5 2.2 1.8l1 .2c1.4.3 2.1.9 2.1 1.9 0 1.2-1.1 2-2.7 2-1.4 0-2.5-.6-2.9-1.8', 'M12 6v1.5', 'M12 16v2'] },
  { id: 'book', label: '阅读', kw: 'book read docs library 书籍 阅读 文档', paths: ['M5 4.5A2.5 2.5 0 0 1 7.5 2H19v16H7.5A2.5 2.5 0 0 0 5 20.5z', 'M5 18.5A2.5 2.5 0 0 1 7.5 16H19v5H7.5A2.5 2.5 0 0 1 5 18.5z'] },
  { id: 'cap', label: '学习', kw: 'study learn school graduation course 学习 课程 教育', paths: ['M2 10l10-5 10 5-10 5-10-5z', 'M6 12v4.5c1.5 1.5 3.6 2.5 6 2.5s4.5-1 6-2.5V12', 'M22 10v5'] },
  { id: 'pencil', label: '写作', kw: 'write edit pencil draft 写作 编辑 草稿', paths: ['M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z', 'M15 5l4 4'] },
  { id: 'nib', label: '文案', kw: 'pen nib design creative 文案 创作 设计', paths: ['M12 19l7-7 3 3-7 7-3-3z', 'M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z', 'M2 2l7.5 7.5', 'M11 11a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'] },
  { id: 'braces', label: '代码', kw: 'code dev braces json script 代码 开发 编程', paths: ['M8 4H7a2 2 0 0 0-2 2v4a2 2 0 0 1-2 2 2 2 0 0 1 2 2v4a2 2 0 0 0 2 2h1', 'M16 4h1a2 2 0 0 1 2 2v4a2 2 0 0 0 2 2 2 2 0 0 0-2 2v4a2 2 0 0 1-2 2h-1'] },
  { id: 'terminal', label: '终端', kw: 'terminal cli shell wsl command 终端 命令 系统', paths: ['M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6z', 'M7 9l3 3-3 3', 'M12 15h5'] },
  { id: 'music', label: '音乐', kw: 'music audio sound song 音乐 音频 声学', paths: ['M9 18V6l11-2v12', 'M6 20a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', 'M17 18a3 3 0 1 0 0-6 3 3 0 0 0 0 6z'] },
  { id: 'cupcake', label: '美食', kw: 'food cake eat recipe 美食 甜点 食谱', paths: ['M7 13l1.3 7.5h7.4L17 13', 'M5 13h14a2.5 2.5 0 0 0 0-5h-.3A3.5 3.5 0 0 0 12 4.5 3.5 3.5 0 0 0 5.3 8H5a2.5 2.5 0 0 0 0 5z', 'M10.5 13l.5 7.5', 'M13.5 13l-.5 7.5'] },
  { id: 'craft', label: '手工', kw: 'craft art hobby scissors diy 手工 创意 爱好', paths: ['M6 4l12 16', 'M18 4L6 20', 'M6 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z', 'M18 4a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'] },
  { id: 'palette', label: '闲聊', kw: 'chat casual palette art theme 闲聊 艺术 主题 绘画', paths: ['M12 2a10 10 0 0 0 0 20c1.4 0 2.5-1.1 2.5-2.5 0-.6-.2-1.2-.6-1.6-.4-.4-.6-.9-.6-1.5 0-1.3 1-2.4 2.4-2.4H18a4 4 0 0 0 4-4c0-4.4-4.5-8-10-8z', 'M7.5 11.5h.01', 'M10 8h.01', 'M14 8h.01', 'M16.5 11.5h.01'] },
  { id: 'stethoscope', label: '健康', kw: 'health medical doctor care 健康 医疗 体检', paths: ['M4 4v5a5 5 0 0 0 10 0V4', 'M9 14v2a4 4 0 0 0 8 0v-2', 'M17 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z', 'M4 4h2', 'M12 4h2'] },
  { id: 'medical', label: '医药', kw: 'medical emergency asterisk star 医药 急救 重要', paths: ['M12 3v18', 'M4.2 7.5l15.6 9', 'M19.8 7.5l-15.6 9'] },
  { id: 'lotus', label: '生活', kw: 'life calm lotus zen relax 生活 放松 冥想', paths: ['M12 20c-3-1.5-5-4.5-5-8 0-3 2-6 5-8 3 2 5 5 5 8 0 3.5-2 6.5-5 8z', 'M12 20c-4.5 0-8-2.5-9-6 2.2-.5 4.2.2 5.7 1.8', 'M12 20c4.5 0 8-2.5 9-6-2.2-.5-4.2.2-5.7 1.8'] },
  { id: 'briefcase', label: '工作', kw: 'work job office briefcase business 工作 办公 职场', paths: ['M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z', 'M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2', 'M3 12h18'] },
  { id: 'chart', label: '数据', kw: 'chart data analytics stats report 数据 分析 统计', paths: ['M3 20h18', 'M6 20v-7h3v7', 'M11 20V8h3v12', 'M16 20v-10h3v10'] },
  { id: 'kettlebell', label: '运动', kw: 'sport fitness kettlebell cardio 运动 健身 有氧', paths: ['M7 10.5a5 5 0 1 0 10 0c0-1.5-.6-2.8-1.6-3.7A4 4 0 0 0 12 4a4 4 0 0 0-3.4 2.8A4.9 4.9 0 0 0 7 10.5z', 'M7.5 14l-1 6h11l-1-6'] },
  { id: 'dumbbell', label: '锻炼', kw: 'gym workout dumbbell strength 锻炼 力量 健身', paths: ['M6 8v8', 'M3 10v4', 'M18 8v8', 'M21 10v4', 'M6 12h12'] },
  { id: 'notebook', label: '笔记', kw: 'note diary notebook memo list 笔记 记录 备忘', paths: ['M7 3h11a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z', 'M4 8h2', 'M4 12h2', 'M4 16h2', 'M10 9h6', 'M10 13h6', 'M10 17h4'] },
  { id: 'scale', label: '决策', kw: 'law balance scale compare 法律 决策 对比 天平', paths: ['M12 3v18', 'M7 21h10', 'M5 7h14', 'M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z', 'M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z'] },
  { id: 'globe-stand', label: '探索', kw: 'explore map geography atlas 探索 地理 规划', paths: ['M12 3a6 6 0 1 0 0 12 6 6 0 0 0 0-12z', 'M15.8 5.2l2.1-2.1', 'M17.5 14.5a8 8 0 0 1-11.3 0', 'M12 17v4', 'M8 21h8'] },
  { id: 'plane', label: '旅行', kw: 'travel trip flight plane vacation 旅行 机票 出行', paths: ['M21 3L3 10.5l7.5 3L13.5 21 21 3z', 'M10.5 13.5L21 3'] },
  { id: 'globe', label: '网络', kw: 'web internet proxy network cloud 网络 代理 网页', paths: ['M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z', 'M2 12h20', 'M12 2a14 14 0 0 1 0 20', 'M12 2a14 14 0 0 0 0 20'] },
  { id: 'wrench', label: '排查', kw: 'tool wrench fix debug repair 排查 工具 修复 维修 折腾', paths: ['M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9L4 17a2.1 2.1 0 0 0 3 3l4.8-4.8a4.5 4.5 0 0 0 5.9-5.9l-2.8 2.8-2.8-2.8 2.6-3z'] },
  { id: 'paw', label: '宠物', kw: 'pet cat dog animal paw 宠物 猫 狗 动物', paths: ['M12 13.5c-2.2 0-4.2 1.8-4.2 3.8 0 1.3 1 2.2 2.4 2.2.7 0 1.2-.3 1.8-.3s1.1.3 1.8.3c1.4 0 2.4-.9 2.4-2.2 0-2-2-3.8-4.2-3.8z', 'M7.5 9.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M11 7.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M14.5 8.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z', 'M17.5 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'] },
  { id: 'flask', label: '实验', kw: 'lab science test experiment flask 实验 测试 科研', paths: ['M9 3h6', 'M10 3v5.5L5 18a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9.5V3', 'M7.5 15h9'] },
  { id: 'brain', label: 'AI / 思考', kw: 'ai brain idea think llm prompt 思考 灵感 模型 提示词', paths: ['M12 4a3 3 0 0 0-3-1 3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 2V4z', 'M12 4a3 3 0 0 1 3-1 3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 2V4z'] },
  { id: 'heart', label: '收藏', kw: 'heart love favorite star 收藏 喜欢 重要', paths: ['M12 20.5l-1.4-1.3C5.4 14.5 2 11.4 2 7.6 2 4.6 4.4 2.5 7.2 2.5c1.7 0 3.4.8 4.8 2.2 1.4-1.4 3.1-2.2 4.8-2.2 2.8 0 5.2 2.1 5.2 5.1 0 3.8-3.4 6.9-8.6 11.6L12 20.5z'] },
  { id: 'plant', label: '日常', kw: 'plant daily grow life habit 日常 绿植 习惯', paths: ['M12 21v-8', 'M7 13h10l-1.5 7h-7L7 13z', 'M12 13c0-3.5-2.5-6-6-6 0 3.5 2.5 6 6 6z', 'M12 11c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z'] },
]);

export const VALID_ICON_IDS = new Set(FOLDER_ICONS.map((i) => i.id));
