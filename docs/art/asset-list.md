# 素材清单（自动生成）

本文件由 `docs/art/tools/gen_pixel_assets.py` 根据 `assets/pixel/manifest.json` 生成，不要手改。
共 70 个 PNG；基准格 16x16；画布 320x180（20x11.25 格）。

| 路径 | 宽 | 高 | 类型 | 说明 |
| --- | --- | --- | --- | --- |
| `assets/pixel/boss/abyss_warden_idle_0.png` | 32 | 32 | boss | anim=idle；role=abyss_warden；frame=0；画布中心对齐 Boss 中心；绘制左上角 = (round(cx)-16, round(cy)-16)；正面朝下不翻转不旋转 |
| `assets/pixel/boss/abyss_warden_idle_1.png` | 32 | 32 | boss | anim=idle；role=abyss_warden；frame=1；画布中心对齐 Boss 中心；绘制左上角 = (round(cx)-16, round(cy)-16)；正面朝下不翻转不旋转 |
| `assets/pixel/enemies/bat_0.png` | 16 | 16 | enemy | enemy=bat；frame=0 |
| `assets/pixel/enemies/bat_1.png` | 16 | 16 | enemy | enemy=bat；frame=1 |
| `assets/pixel/enemies/skeleton_0.png` | 16 | 16 | enemy | enemy=skeleton；frame=0 |
| `assets/pixel/enemies/skeleton_1.png` | 16 | 16 | enemy | enemy=skeleton；frame=1 |
| `assets/pixel/enemies/skeleton_archer_elite_0.png` | 16 | 16 | enemy | variant=elite；enemy=skeleton_archer；frame=0；默认格子左上角；素材朝右，程序向左时水平翻转；程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制 |
| `assets/pixel/enemies/skeleton_archer_elite_1.png` | 16 | 16 | enemy | variant=elite；enemy=skeleton_archer；frame=1；默认格子左上角；素材朝右，程序向左时水平翻转；程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制 |
| `assets/pixel/enemies/slime_0.png` | 16 | 16 | enemy | enemy=slime；frame=0 |
| `assets/pixel/enemies/slime_1.png` | 16 | 16 | enemy | enemy=slime；frame=1 |
| `assets/pixel/enemies/slime_elite_0.png` | 16 | 16 | enemy | variant=elite；enemy=slime；frame=0；默认格子左上角；素材朝右，程序向左时水平翻转；程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制 |
| `assets/pixel/enemies/slime_elite_1.png` | 16 | 16 | enemy | variant=elite；enemy=slime；frame=1；默认格子左上角；素材朝右，程序向左时水平翻转；程序按 radiusMult=1.25 最近邻放大为 20x20 后以碰撞圆心居中绘制 |
| `assets/pixel/enemies/wisp_0.png` | 16 | 16 | enemy | enemy=wisp；frame=0 |
| `assets/pixel/enemies/wisp_1.png` | 16 | 16 | enemy | enemy=wisp；frame=1 |
| `assets/pixel/hero/hero_attack_0.png` | 24 | 16 | hero | anim=attack；frame=0；24x16 画布左侧 16 列为主体格，绘制时按主体格左上角对齐 |
| `assets/pixel/hero/hero_attack_1.png` | 24 | 16 | hero | anim=attack；frame=1；24x16 画布左侧 16 列为主体格，绘制时按主体格左上角对齐 |
| `assets/pixel/hero/hero_attack_2.png` | 24 | 16 | hero | anim=attack；frame=2；24x16 画布左侧 16 列为主体格，绘制时按主体格左上角对齐 |
| `assets/pixel/hero/hero_idle_0.png` | 16 | 16 | hero | anim=idle；frame=0 |
| `assets/pixel/hero/hero_idle_1.png` | 16 | 16 | hero | anim=idle；frame=1 |
| `assets/pixel/hero/hero_walk_0.png` | 16 | 16 | hero | anim=walk；frame=0 |
| `assets/pixel/hero/hero_walk_1.png` | 16 | 16 | hero | anim=walk；frame=1 |
| `assets/pixel/hero/hero_walk_2.png` | 16 | 16 | hero | anim=walk；frame=2 |
| `assets/pixel/hero/hero_walk_3.png` | 16 | 16 | hero | anim=walk；frame=3 |
| `assets/pixel/icons/blessing_c_boots.png` | 16 | 16 | icon | role=blessing_c_boots；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_burn.png` | 16 | 16 | icon | role=blessing_c_burn；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_crit.png` | 16 | 16 | icon | role=blessing_c_crit；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_crit_dmg.png` | 16 | 16 | icon | role=blessing_c_crit_dmg；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_dash_cd.png` | 16 | 16 | icon | role=blessing_c_dash_cd；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_frost.png` | 16 | 16 | icon | role=blessing_c_frost；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_magnet.png` | 16 | 16 | icon | role=blessing_c_magnet；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_pierce.png` | 16 | 16 | icon | role=blessing_c_pierce；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_sharp.png` | 16 | 16 | icon | role=blessing_c_sharp；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_swift.png` | 16 | 16 | icon | role=blessing_c_swift；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_vamp.png` | 16 | 16 | icon | role=blessing_c_vamp；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_c_vitality.png` | 16 | 16 | icon | role=blessing_c_vitality；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_f_life_crystal.png` | 16 | 16 | icon | role=blessing_f_life_crystal；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_berserk.png` | 16 | 16 | icon | role=blessing_r_berserk；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_cryo_core.png` | 16 | 16 | icon | role=blessing_r_cryo_core；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_dash_blast.png` | 16 | 16 | icon | role=blessing_r_dash_blast；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_dash_slash.png` | 16 | 16 | icon | role=blessing_r_dash_slash；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_echo_strike.png` | 16 | 16 | icon | role=blessing_r_echo_strike；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_multishot.png` | 16 | 16 | icon | role=blessing_r_multishot；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_pyro_core.png` | 16 | 16 | icon | role=blessing_r_pyro_core；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/icons/blessing_r_sword_wave.png` | 16 | 16 | icon | role=blessing_r_sword_wave；frame=0；默认左上角；程序按 2× 绘制进卡面 icon rect [24,37,32,32] |
| `assets/pixel/pickups/chest.png` | 16 | 16 | pickup | item=chest |
| `assets/pixel/pickups/coin.png` | 16 | 16 | pickup | item=coin |
| `assets/pixel/pickups/heart.png` | 16 | 16 | pickup | item=heart |
| `assets/pixel/pickups/key.png` | 16 | 16 | pickup | item=key |
| `assets/pixel/pickups/xp_gem.png` | 16 | 16 | pickup | item=xp_gem；frame=0；默认格子左上角；程序以格子中心居中绘制 |
| `assets/pixel/projectiles/arrow_shortbow.png` | 16 | 16 | projectile | role=arrow_shortbow；frame=0；几何中心对齐弹体中心 (round(x), round(y))；素材朝右 0°；程序按飞行方向绕锚点旋转 |
| `assets/pixel/projectiles/arrow_skeleton_archer.png` | 16 | 16 | projectile | role=arrow_skeleton_archer；frame=0；几何中心对齐弹体中心 (round(x), round(y))；素材朝右 0°；程序按飞行方向绕锚点旋转 |
| `assets/pixel/projectiles/bolt_staff.png` | 16 | 16 | projectile | role=bolt_staff；frame=0；几何中心对齐弹体中心 (round(x), round(y))；素材朝右 0°；中心对称，可旋转 |
| `assets/pixel/projectiles/orb_abyss_warden.png` | 16 | 16 | projectile | role=orb_abyss_warden；frame=0；几何中心对齐弹体中心 (round(x), round(y))；无方向；程序不旋转不翻转 |
| `assets/pixel/tiles/door_closed.png` | 16 | 16 | tile | tile=door_closed |
| `assets/pixel/tiles/floor_a.png` | 16 | 16 | tile | tile=floor；variant=a |
| `assets/pixel/tiles/floor_b.png` | 16 | 16 | tile | tile=floor；variant=b |
| `assets/pixel/tiles/floor_c_moss.png` | 16 | 16 | tile | tile=floor；variant=c_moss |
| `assets/pixel/tiles/stairs_down.png` | 16 | 16 | tile | tile=stairs_down |
| `assets/pixel/tiles/wall_front.png` | 16 | 16 | tile | tile=wall_front |
| `assets/pixel/tiles/wall_top.png` | 16 | 16 | tile | tile=wall_top |
| `assets/pixel/touch/btn_attack.png` | 64 | 64 | touch | role=btn_attack；建议显示 64px（素材 64px 的 1×） |
| `assets/pixel/touch/btn_dash.png` | 64 | 64 | touch | role=btn_dash；建议显示 64px（素材 64px 的 1×） |
| `assets/pixel/touch/btn_interact.png` | 48 | 48 | touch | role=btn_interact；frame=0；建议显示 48px（素材 48px 的 1×）；左上角；DOM 覆盖层按 flow-ui centerRatio [0.94,0.56] 与显示尺寸 48/96 定位矩形 |
| `assets/pixel/touch/btn_pause.png` | 48 | 48 | touch | role=btn_pause；建议显示 48px（素材 48px 的 1×） |
| `assets/pixel/touch/joystick_base.png` | 96 | 96 | touch | role=joystick_base；建议显示 96px（素材 96px 的 1×） |
| `assets/pixel/touch/joystick_knob.png` | 48 | 48 | touch | role=joystick_knob；建议显示 48px（素材 48px 的 1×） |
| `assets/pixel/ui/hp_bar_fill.png` | 64 | 10 | ui | role=hp_bar_fill；64x10 满血宽度，程序按 hp/maxHp 裁剪后绘制 |
| `assets/pixel/ui/hp_bar_frame.png` | 64 | 10 | ui | role=hp_bar_frame；64x10，绘制在血条左上角；填充层按当前血量裁剪宽度后叠在同一位置 |
| `assets/pixel/ui/hud_heart_empty.png` | 16 | 16 | ui | role=hud_heart_empty |
| `assets/pixel/ui/hud_heart_full.png` | 16 | 16 | ui | role=hud_heart_full |
