// 筛选项。每项按标签归类，同组之间取并集，不同组之间取交集。
// 叙述性诡计之类的手法一旦标出就是剧透，不设筛选。
const tag=re=>b=>b.tags.some(t=>re.test(t))
export const facets={
 风格:{本格解谜:tag(/^(本格|密室|不在场证明|建筑|暴风雪山庄|推理社|奇塔|谜题|不可能犯罪|孤岛|时刻表|童谣|推理)$/),社会派:tag(/社会派|下岗|腐败|冤案|阶层/),警察办案:tag(/刑警|警探|警察|刑侦|军警|特案组|女警/),私家侦探与硬汉:tag(/私家侦探|硬汉|黑色小说/),心理与惊悚:tag(/惊悚|犯罪心理|心理|侧写|催眠|心理悬疑/),日常之谜:tag(/日常/),历史推理:tag(/历史|唐代|宋代|明代|清代|晚清|民国|中世纪|古希腊|公案|幕末|江户/),间谍与谍战:tag(/间谍|谍战|冷战|特工|密谋/),怪盗与侠盗:tag(/怪盗|侠盗|窃贼|盗窃/),公案与武侠:tag(/公案|武侠/),法庭:tag(/法庭|检察官|律师|法官|法院/),幽默:tag(/幽默|喜剧|滑稽|荒诞|轻松/),科幻与设定:tag(/科幻|超能力|虚拟世界|平行世界|幻想|奇幻|时间循环/)},
 经典套路:{暴风雪山庄:tag(/^暴风雪山庄$/),密室:tag(/^(密室|不可能犯罪)$/),孤岛:tag(/^孤岛$/),不在场证明:tag(/不在场证明|时刻表/),童谣与诅咒:tag(/童谣|诅咒|传说/),连环案:tag(/连环案|连环案件|模仿犯/),旧案重启:tag(/旧案|冷案|积案|悬案|旧怨|旧仇/),失踪:tag(/失踪|寻人/),身份之谜:tag(/身份|身世|失忆|双胞胎/),密码与暗号:tag(/密码|暗号|匿名信/),绑架与限时:tag(/绑架|限时/),遗产与家族:tag(/遗产|家族|遗言/),复仇:tag(/复仇|赎罪/)},
 舞台:{列车与铁路:tag(/列车|铁路|地铁|电车|时刻表/),校园:tag(/校园|大学|推理社|教师/),庄园与老宅:tag(/庄园|大宅|老宅|豪宅|山庄|别墅|建筑/),小镇与村庄:tag(/小镇|村庄|乡村|乡镇|渔村|小城/),大都市:tag(/都市|商店街|夜市/),海边与岛屿:tag(/孤岛|海岛|岛屿|海岸|海边|岛城/),冰雪:tag(/雪|冬季|北极|极地|极夜/),沙漠与荒野:tag(/沙漠|荒野|草原|雨林|丛林/),船与旅途:tag(/轮船|游轮|旅行|航海|公路/)},
 主角:{女侦探:tag(/女侦探|女警|女主角/),名侦探:b=>!!b.detective,记者与作家:tag(/记者|作家|媒体/),法医与技术:tag(/法医|科学侦查|痕迹|解剖/),少年与少女:tag(/少年|少女|童年|青春/),搭档:tag(/搭档|夫妻/)},
 年代:{'1900 年前':b=>b.year<1900,'1900–1929':b=>b.year>=1900&&b.year<1930,'1930–1959':b=>b.year>=1930&&b.year<1960,'1960–1989':b=>b.year>=1960&&b.year<1990,'1990–2009':b=>b.year>=1990&&b.year<2010,'2010 年后':b=>b.year>=2010}
}
// 每个筛选标签的英文，显示在筛选面板里；加标签时一并补上。
export const terms={本格解谜:'Honkaku',社会派:'Social School',警察办案:'Police Procedural',私家侦探与硬汉:'Hardboiled',心理与惊悚:'Psychological',日常之谜:'Everyday Mystery',历史推理:'Historical',间谍与谍战:'Spy Fiction',怪盗与侠盗:'Gentleman Thief',公案与武侠:'Gong’an & Wuxia',法庭:'Courtroom',幽默:'Humour',科幻与设定:'Sci-Fi & Fantasy',
 暴风雪山庄:'Closed Circle',密室:'Locked Room',孤岛:'Lone Island',不在场证明:'Alibi',童谣与诅咒:'Rhymes & Curses',连环案:'Serial Crimes',旧案重启:'Cold Case',失踪:'Missing Person',身份之谜:'Hidden Identity',密码与暗号:'Codes & Ciphers',绑架与限时:'Kidnap & Countdown',遗产与家族:'Family & Inheritance',复仇:'Revenge',
 列车与铁路:'Trains & Railways',校园:'Campus',庄园与老宅:'Manors & Mansions',小镇与村庄:'Towns & Villages',大都市:'Metropolis',海边与岛屿:'Coast & Islands',冰雪:'Snow & Ice',沙漠与荒野:'Desert & Wilderness',船与旅途:'Ships & Journeys',
 女侦探:'Female Detective',名侦探:'Famous Detective',记者与作家:'Journalist & Writer',法医与技术:'Forensics',少年与少女:'Young Sleuths',搭档:'Partners','1900 年前':'Before 1900','2010 年后':'Since 2010'}
const groups=Object.keys(facets)
// picked 形如 {风格:['社会派'],年代:['1960–1989']}
export const passes=(b,picked,skip)=>groups.every(g=>g===skip||!picked[g]?.length||picked[g].some(n=>facets[g][n](b)))
