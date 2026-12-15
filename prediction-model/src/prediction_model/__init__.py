"""prediction_model 包初始化文件。

作用与必要性：
1. 标识标准 Python 包（Regular Package）：配合 src/ 布局与 uv_build 构建后端，
   确保打包、模块导入（prediction_model.*）及 CLI 入口解析正常工作，避免退化为隐式命名空间包。
2. 保持无副作用（Side-effect Free）：不应在 __init__.py 顶层编写模型训练、I/O 或服务启动逻辑，
   因为导入包内任意子模块时都会先执行本文件；相关初始化应放在 FastAPI lifespan 或各自入口中。
3. 公共接口与变量导出（Export）：可在需要时于此处聚合导出包级公共变量、常量、类或函数，
   并配合 __all__ 控制 `from prediction_model import *` 及对外暴露的公共 API 边界。
"""
