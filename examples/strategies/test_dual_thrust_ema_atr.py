import sys
import os

# Add examples/strategies to sys.path
sys.path.insert(0, os.path.dirname(__file__))

from dual_thrust_ema_atr import DualThrustEmaAtrStrategy

def test_dual_thrust_parameters_structure():
    assert DualThrustEmaAtrStrategy.author == "Quant Master"
    assert "lookback_window" in DualThrustEmaAtrStrategy.parameters
    assert "k1" in DualThrustEmaAtrStrategy.parameters
    assert "k2" in DualThrustEmaAtrStrategy.parameters
    assert "fixed_size" in DualThrustEmaAtrStrategy.parameters
    assert DualThrustEmaAtrStrategy.lookback_window == 20
    assert DualThrustEmaAtrStrategy.k1 == 0.5
    assert DualThrustEmaAtrStrategy.k2 == 0.5

def test_dual_thrust_lifecycle_methods():
    strat = DualThrustEmaAtrStrategy(None, "dt_test", "IF2406.CFFEX", {})
    assert hasattr(strat, "on_init")
    assert hasattr(strat, "on_start")
    assert hasattr(strat, "on_stop")
    assert hasattr(strat, "on_bar")
