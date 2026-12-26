# 黄埔公交共用城区

在开始页点「城市地图 · 选车驾驶」，平移、双指缩放或点加减号，点车标选择线路，再切换方向和发车。驾驶中可点「地图换车」。点「自由驾驶」可手动进入支路，报站暂停。点「回线」会将车移至所选线路最近的车道并恢复报站。回线按距离判断，往返重叠的路段可能选中另一次经过。

[© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/)。src/city327.json、src/services.json、public/districts 中的 OSM 衍生数据库按 ODbL 1.0 提供。[AWS Terrain Tiles / Mapzen](https://registry.opendata.aws/terrain-tiles/) 提供局部高程，参见[原始高程来源与署名](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)。仅用于游戏，不能据此导航或乘车。

## 范围和取舍

- 北部区域的 327、396、333、327A、446、夜60、328 共 13 个方向，368 次停站，含往返重叠和环线重复停站。线位范围为东经 113.41894–113.59062、北纬 23.15863–23.23468。场景按东经 113.5180729、北纬 23.1818795 的 WGS84 原点近似投影，X 向东、Z 向南，未加 GCJ 偏移。区域裁切约 20.75 × 11.15 公里，按 1 公里格网划分 249 个非空文件，按实际包围范围加载约 1,200 米内的场景，超过 1,550 米释放。PWA 安装时仍会缓存这些文件。
- 327 沿用原有快照。双向原始线每 5 米采样 3,018 / 2,410 次，距最近 OSM 道路最大偏差不到 0.01 米。去程仍有 177 条推断边。游戏在转弯处做小范围圆角并延伸终端停靠区。
- 其余线路使用原有公开站序。通过站名、别名、公交关系匹配 OSM 停靠点，吸附到可连接的路网节点，按经过公交关系的道路优先寻找路径。部分站如力康路东、黄埔军校小学、峻福路南缺少直接匹配，用前后站间路径估算。OSM 的部分公交关系与现用站序不同。示意行车允许双向，不还原单行限制、全部立交高差或真实车道数。
- 5,664 条道路含步道，去重后合成铺装，地图绘制 5,217 段可见线。按连接分支和信号、过街节点布置交通设施。地块、楼宇、水面、林地与路网共用，同一世界内换乘时重置车辆与线路覆盖层。当前公交走廊额外绘制游戏路面、路缘、停靠、绿化、灯具和导航标记。换线时这些细节和 AI 车流可能变化。离开线路可以自由转向，距道路中心线超过 10 米时有软引导，无建筑硬碰撞。
- 4,603 个 OSM 建筑轮廓，只有少数有高度或层数，层高按 3.2 米，其余按用途估高。另有 1,500 个推算体量，仅在无轮廓的城市地块内按边界方向与退界生成，存于 inferred 字段。19 个与车道冲突的轮廓排除，导出时校验所有建筑距中心线超过 15.8 米。543 片水面、158 片林地与公园，部分区域数据稀疏。仅处理 way，未拼接多多边形关系。远山仅覆盖原 327 附近，按 40 米采样、距道路 160 米内压平。

## 数据复现

从 [Overpass](https://overpass-api.de/api/interpreter) 导出以下查询。区域数据基于 2026-12-22 UTC 10:11–10:13 快照，后续查询会变化。前四项加查询头 `[out:json][timeout:150][bbox:23.115,113.38,23.26,113.61];`。

| 文件 | 查询 |
|---|---|
| ways.json | `way[highway][highway!~"footway\|steps\|path\|cycleway\|construction\|motorway"];out geom;` |
| blocks.json | `(way[building];way[natural];way[landuse];way[leisure];way[waterway];);out geom;` |
| stops.json | `(node[highway=bus_stop];node[public_transport];);out;` |
| relations.json | `relation[route=bus][ref~"^(396\|333\|327A\|446\|夜60\|328)$"];out geom;` |
| nodes.json | `[out:json][timeout:70];node[highway~"traffic_signals\|crossing"](23.13,113.401,23.249,113.605);out;` |
| overpass-api.de.json | `[out:json][timeout:55];way(23.167,113.473,23.229,113.535);out geom;` |

下载 https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/3339/1775.png 及同级 1776.png、1777.png，保留原名放进相同目录。安装 Python 3、Shapely 2.2、NetworkX、Pillow 和 Node。仓库根目录依次运行 `python scripts/network.py 原始数据目录` 和 `python scripts/city327.py 原始数据目录`。输入中 446 的 OSM 关系 7378788 把永顺大道的站点追加在终点后，导出时按站序修正。若上游关系更新，需重新核对。

安装 Playwright 后运行 `node scripts/check-city.cjs 截图目录` 模拟平板地图选车、缩放、换车和同路段对照。默认使用 Edge，可用 BROWSER_CHANNEL 指定浏览器。

## 329 路鱼珠环线（2026-12-26）

全图现有 8 条线路、14 个方向、391 次停站。329 从地铁鱼珠站总站经茅岗、港湾、大沙、丰乐南路，到地铁裕丰围站北行站后返回鱼珠，23 次停靠。[车来了](https://chelaile.net.cn/routes/guangzhou/329)确认环线及主要站点，[广州交通维基](https://ctwiki.top/index.php?title=329)提供逐站顺序和道路。OSM 旧关系 6859650、6859651 仅用于定位，中间改用北行站。道路和站位为游戏推算。鱼珠与北部共用坐标、地图及换车功能，中间未铺设连接道路。src/city329.json 同样按 ODbL 1.0 提供。

南区使用单独的 Overpass 输入目录。沿用上表的文件名和查询，bbox 改为 23.075,113.4,23.125,113.475，ways 单独使用 23.09,113.418,23.119,113.462。relations 仅取 ref=329，stops 仅取 highway=bus_stop，nodes 也使用南区 bbox。无需高程或 overpass-api.de.json。依次执行 `python scripts/network.py 南区目录 --329` 和 `python scripts/city327.py 南区目录 --329`。两区共用 services.json，各自更新所属线路。
