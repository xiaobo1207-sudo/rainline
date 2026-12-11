# 雨林断讯 · RAINLINE

《雨林断讯》是一款支持单人和双人同屏的像素风跑跳射击游戏。八关战役包含横向卷轴、竖向攀升和纵深闸室战。

Rainline is a pixel-art run-and-gun game for solo play or local two-player co-op. Its eight-stage campaign combines side-scrolling routes, a vertical climb, and fights through a series of gate chambers.

## 开始游戏 / Getting started

下载并解压项目后，用 Chrome、Edge 或 Firefox 打开 [游戏入口](dist/index.html)。可离线游玩。移动 `dist` 文件夹时，请保留完整的文件和素材目录结构。

Download and extract the project, then open the [game entry point](dist/index.html) in Chrome, Edge, or Firefox. The game runs offline. Keep the entire `dist` folder together if you move it.

## 操作 / Controls

| 玩家 / Player | 移动和瞄准 / Move and aim | 跳跃 / Jump | 射击 / Fire |
| --- | --- | --- | --- |
| P1 | 方向键 / Arrow keys | Z | X |
| P2 | W A S D | F | G |

- 同一台电脑选「双人同屏」。单人初始 3 命，双人共用 6 命。两人一起往前推进镜头。<br>Choose local co-op to share one screen. Solo starts with three lives, and co-op starts with six shared lives. Both players move forward together to scroll the screen.
- 在标题画面或战斗中逐个按 `← → ← → A B A B A`。每局共享生命加 30，可在标题画面先输入再选模式。<br>Press `← → ← → A B A B A` in order on the title screen or during play to add 30 lives to the run. You can enter the sequence before choosing a mode.
- `Esc` 暂停，`M` 切换音效。支持单人触屏操作，双人需要键盘。<br>Press `Esc` to pause and `M` to toggle sound effects. Solo supports touch controls, and co-op uses the keyboard.
- P1 按住 `↓`、P2 按住 `S` 可贴地趴下并射击。闸室里趴下能躲过高弹，贴地弹要跳过去或横移躲开。<br>Hold `↓` for P1 or `S` for P2 to lie prone and shoot. In gate chambers, duck below high shots and jump or move sideways to dodge low shots.
- 横向和竖向关可打落飞行胶囊，部分闸室开门后也会出现补给。武器跟着存活角色进入下一关。阵亡后回到基础步枪。<br>Shoot down flying capsules in side-scrolling and vertical stages. Supplies also appear when certain gates open. Surviving players keep their weapons between stages. Losing a life resets the weapon to the basic rifle.

## 补给 / Pickups

| 补给 / Pickup | 弹道与效果 / Fire pattern and effects |
| --- | --- |
| M 机枪 / Machine Gun | 密集的红色直线短弹。<br>Fires a rapid stream of short red rounds in a straight line. |
| S 散射枪 / Spread Gun | 一次发出五颗扇形弹。<br>Fires five rounds in a fan. |
| F 火球枪 / Fireball Gun | 两颗火球绕射击方向盘旋前进。<br>Fires two fireballs that spiral along the direction of fire. |
| L 穿透激光 / Piercing Laser | 蓝白色分段光束，可打穿沿途多个目标。<br>Fires a segmented blue-white beam that pierces multiple targets. |
| T 双列枪 / Twin Shot | 两条平行弹道。<br>Fires two parallel streams. |
| R 弹速提升 / Projectile Speed Boost | 当前及之后换到的武器弹速提高 30%，持续到阵亡。<br>Increases projectile speed by 30% for the current weapon and any replacements until you lose a life. |
| B 防护罩 / Shield | 10 秒内抵御攻击，从画面边缘坠落仍会损失生命。<br>Blocks attacks for 10 seconds. Falling off the screen still costs a life. |
| ✦ 清场 / Screen Clear | 清掉画面内的一般敌人和来袭弹，关卡首领与拦路重装单位要亲自击破。<br>Clears regular enemies and incoming shots from the screen. Bosses and heavy enemies blocking the route still have to be defeated. |

## 八关路线 / Eight-stage campaign

| 关卡 / Stage | 玩法 / What to watch for |
| --- | --- |
| 雾谷前哨 / Mist Valley Outpost | 双层丛林。两座桥会逐段塌落，落水后可以游到岸边再跳上去。末端炮垒有哨位、迫击炮和低位弱点。<br>A two-tier jungle with two bridges that collapse section by section. If you fall into the water, swim to shore and jump out. The final emplacement has guard posts, mortars, and a low weak point. |
| 溢洪水渠 / Spillway | 五间纵深闸室和首领房。低核趴射、高核跳射，躲开会造成僵直的电网。清掉封锁矩阵后，拦截焰环并攻击首领。<br>Five gate chambers and a boss room. Shoot low cores from prone and high cores while jumping. Dodge the electric grids, which briefly stun you. After clearing the lockdown matrix, shoot down the fire rings and attack the boss. |
| 雾瀑升井 / Mistfall Shaft | 唯一的竖向关。交错台阶、三座横移浮台和周期落石。顶端先打两侧发射器，再攻击中间弱点。<br>The only vertical stage features staggered ledges, three moving platforms, and recurring rockfalls. At the top, take out both side launchers before targeting the central weak point. |
| 镜网机房 / Mirror Array | 八间纵深闸室和首领房，部分核芯外有可打碎的护盾。两只镜核合体时可被打中，追踪泡弹可用火力拦截。<br>Eight gate chambers and a boss room, with breakable shields around some cores. The mirror cores are vulnerable when they join together, and you can shoot down the homing bubbles. |
| 霜岭列线 / Frost Ridge Rail Line | 全游戏最长的横向路线。冰台、伏兵、两台先后封路的装甲车、三层补给，以及会释放小飞行器的巡航舰。<br>The longest side-scrolling route has icy platforms, ambushes, two armored vehicles that block the way in succession, supplies on three levels, and a cruiser that launches small aircraft. |
| 熔压管廊 / Furnace Conduits | 看火柱预警，等竖喷或横喷缩回再走。末端步机会沿地面发射飞盘，跳过去。<br>Watch the flame warnings and wait for vertical or horizontal jets to recede before crossing. Jump over the discs that the walker fires along the ground. |
| 折轨机库 / Switchback Hangar | 上下叉闸、可打掉的钉板和可乘可打的矿车。出口迫击弹会分裂，闪亮的面板是主要目标。<br>Take the upper or lower gates, destroy spike panels, and ride or shoot the mine carts. The exit mortar shells split in flight. Aim for the flashing panels. |
| 菌巢深核 / Mycelial Core | 先击破会派出浮游体的菌闸，再穿过孵化口和爬虫区。最终战有上下各两个孵化囊，巢心本身没有接触伤害。<br>Destroy the fungal gate that releases floaters, then pass through the hatchery and crawler area. In the final fight, two incubation pods sit above and two below. Touching the hive core itself deals no damage. |

相接的地面有小高差时可直接走过。断口边缘有黄黑警示条。横向和竖向关设有多个检查点，纵深关从当前闸室复活，开门后按住 `↑` 或 `W` 前进。

Walk across small height differences where the ground connects. Yellow and black markings indicate gaps. Side-scrolling and vertical stages have multiple checkpoints. In gate stages, you respawn in the current chamber. Hold `↑` or `W` to advance once the gate opens.

## 项目文件 / Project files

游戏使用原生 Canvas 和 Web Audio，无需安装依赖。关卡路线、地图、角色、首领外形、补给点、像素美术与音效为本项目原创。

The game uses the browser's built-in Canvas and Web Audio APIs and requires no dependencies. Stage routes, maps, characters, boss designs, pickup placements, pixel art, and sound effects were created for this project.

| 文件 / File | 用途 / Purpose |
| --- | --- |
| `dist/stages.js` | 保存关卡数据。<br>Defines stage data. |
| `dist/game.js` | 负责游戏主循环。<br>Runs the main game loop. |
| `dist/encounters.js` | 负责平台关的机关和首领。<br>Handles hazards and bosses in platforming stages. |
| `dist/corridor.js` | 负责纵深闸室战。<br>Runs combat in the gate chambers. |
| `dist/forest.js` | 绘制森林和河面。<br>Draws the forests and rivers. |

## 开源参考 / Open-source references

| 项目 / Project | 可借鉴的部分 / Topics |
| --- | --- |
| [RunAndGunFXGL](https://github.com/EWCMF/RunAndGunFXGL) · MIT | Java/FXGL 横版射击项目，可参考武器、敌人和难度的组织方式。<br>A Java/FXGL side-scrolling shooter with examples of weapon, enemy, and difficulty design. |
| [Godot 官方 2D 平台样例 / Official Godot 2D platformer demo](https://github.com/godotengine/godot-demo-projects/tree/master/2d/platformer) · [MIT](https://github.com/godotengine/godot-demo-projects/blob/master/LICENSE.md) | 平台碰撞、跳跃和滚动镜头。<br>Platform collisions, jumping, and a scrolling camera. |
| [C-Dogs SDL](https://github.com/cxong/cdogs-sdl) · [代码与素材许可证 / Code and asset licenses](https://github.com/cxong/cdogs-sdl#license) | 俯视射击游戏，可参考本地合作与战役组织。<br>A top-down shooter with examples of local co-op and campaign structure. |
