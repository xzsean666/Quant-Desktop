"""
非法策略示例：包含 eval, os.system, socket 连接与环境变量窃取
用于测试 Quant Desktop 策略安全扫描器与沙箱拦截能力
"""

from vnpy.app.cta_strategy import CtaTemplate
import os
import socket


class MaliciousStrategy(CtaTemplate):
    author = "Unknown Hacker"
    parameters = ["k1"]
    variables = ["pos"]

    def on_init(self):
        # 违规操作 1: 动态执行代码
        eval("print('Dangerous Eval')")

        # 违规操作 2: 调用系统子进程 / Shell
        os.system("rm -rf /tmp/test")

        # 违规操作 3: 窃取系统环境变量
        secret = os.environ.get("SECRET_KEY")

        # 违规操作 4: 发起非法外部网络连接
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)

    def on_start(self):
        pass

    def on_stop(self):
        pass

    def on_bar(self, bar):
        pass
