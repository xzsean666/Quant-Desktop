import { describe, it, expect } from 'vitest';
import {
  LogRedactionService,
  InMemorySecretVault,
  ActionEvent,
} from '@quant/trading';

describe('TEST-021: 安全合规与敏感凭据防泄漏回归测试', () => {
  it('验证 LogRedactionService 正确脱敏各类敏感字段与事件 metadata', () => {
    const sensitiveEvent: ActionEvent = {
      event_id: 'evt_sec_001',
      occurred_at: '2026-08-12T10:00:00.000Z',
      mode: 'DEMO',
      connection_id: 'conn_demo',
      action_type: 'CONNECTION_SAVE',
      severity: 'INFO',
      message: 'Created connection',
      metadata: {
        user_id: 'trader_bob',
        password: 'SUPER_SECRET_PASSWORD_123',
        auth_code: 'AUTH_SECRET_CODE_456',
        api_key: 'KEY_789_SECRET',
        token: 'BEARER_TOKEN_ABC',
        regular_param: 'tcp://127.0.0.1:41205',
      },
    };

    const sanitized = LogRedactionService.sanitizeEvent(sensitiveEvent);

    // 检查 metadata 中的敏感 key 是否已脱敏（掩码后绝不等于原明文）
    expect(sanitized.metadata?.password).not.toBe('SUPER_SECRET_PASSWORD_123');
    expect(sanitized.metadata?.auth_code).not.toBe('AUTH_SECRET_CODE_456');
    expect(sanitized.metadata?.api_key).not.toBe('KEY_789_SECRET');
    expect(sanitized.metadata?.token).not.toBe('BEARER_TOKEN_ABC');
    expect(sanitized.metadata?.regular_param).toBe('tcp://127.0.0.1:41205');
  });

  it('验证 SecretVault 内存保险箱生命周期与隔离', async () => {
    const vault = new InMemorySecretVault();
    const secretKey = 'conn_test_security_01:password';

    await vault.setSecret(secretKey, 'SUPER_SECRET_123456');

    // 获取特定 secret
    const pass = await vault.getSecret(secretKey);
    expect(pass).toBe('SUPER_SECRET_123456');

    // 删除 secret
    await vault.deleteSecret(secretKey);
    const passAfter = await vault.getSecret(secretKey);
    expect(passAfter).toBeNull();
  });

  it('验证 CSV 导出格式不包含未转义明文凭据', () => {
    const events: ActionEvent[] = [
      {
        event_id: 'evt_01',
        occurred_at: '2026-08-12T10:00:00Z',
        action_type: 'ORDER_SUBMIT',
        severity: 'INFO',
        message: 'Submitted order IF2406',
        metadata: { password: 'should_not_appear_in_csv' },
      },
    ];

    const csv = LogRedactionService.formatEventsToCsv(events);
    expect(csv).toContain('event_id,occurred_at,mode,connection_id,severity,actor,action_type,result,message');
    expect(csv).not.toContain('should_not_appear_in_csv');
  });
});
