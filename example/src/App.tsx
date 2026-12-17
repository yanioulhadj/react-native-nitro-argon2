import { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import argon2, {
  hash,
  hashSync,
  verify,
  verifySync,
} from 'react-native-nitro-argon2';

type TestResult = { name: string; ok: boolean; detail?: string };

// Vectors from the Argon2 reference implementation (src/test.c, version 0x13).
const VECTORS = [
  {
    mode: 'argon2i' as const,
    rawHash: 'c1628832147d9720c5bd1cfd61367078729f6dfb6f8fea9ff98158e0d7816ed0',
    encodedHash:
      '$argon2i$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$wWKIMhR9lyDFvRz9YTZweHKfbftvj+qf+YFY4NeBbtA',
  },
  {
    mode: 'argon2id' as const,
    rawHash: '09316115d5cf24ed5a15a31a3ba326e5cf32edc24702987c02b6566f61913cf7',
    encodedHash:
      '$argon2id$v=19$m=65536,t=2,p=1$c29tZXNhbHQ$CTFhFdXPJO1aFaMaO6Mm5c8y7cJHAph8ArZWb2GRPPc',
  },
];

async function expectThrow(fn: () => unknown): Promise<string | undefined> {
  try {
    await fn();
    return undefined;
  } catch (e) {
    return (e as Error).message;
  }
}

async function runSelfTests(): Promise<TestResult[]> {
  const results: TestResult[] = [];
  const add = (name: string, ok: boolean, detail?: string) =>
    results.push({ name, ok, detail });

  for (const v of VECTORS) {
    const r = await argon2('password', 'somesalt', {
      mode: v.mode,
      iterations: 2,
      memory: 65536,
      parallelism: 1,
      hashLength: 32,
    });
    add(
      `${v.mode} reference vector (async)`,
      r.rawHash === v.rawHash && r.encodedHash === v.encodedHash
    );
    const s = hashSync('password', {
      mode: v.mode,
      iterations: 2,
      memory: 65536,
      salt: '736f6d6573616c74', // "somesalt" in hex
      saltEncoding: 'hex',
    });
    add(
      `${v.mode} reference vector (sync, hex salt)`,
      s.encodedHash === v.encodedHash
    );
    add(`${v.mode} verify ok`, await verify(v.encodedHash, 'password'));
    add(
      `${v.mode} verify wrong password`,
      !(await verify(v.encodedHash, 'Password'))
    );
  }

  const a = await hash('hunter2');
  const b = await hash('hunter2');
  add('random salt differs', a.encodedHash !== b.encodedHash);
  add(
    'default params',
    a.encodedHash.startsWith('$argon2id$v=19$m=19456,t=2,p=1$')
  );
  add(
    'verifySync',
    verifySync(a.encodedHash, 'hunter2') && !verifySync(a.encodedHash, 'nope')
  );

  const p4 = await hash('pw', { parallelism: 4, memory: 8192 });
  add('parallelism 4', await verify(p4.encodedHash, 'pw'));

  let err = await expectThrow(() => hash('pw', { salt: 'short' }));
  add('rejects short salt', !!err, err);
  err = await expectThrow(() => verify('not-a-hash', 'pw'));
  add('rejects malformed hash', !!err, err);
  err = await expectThrow(() => hash('pw', { iterations: 1.5 }));
  add('rejects non-integer param', !!err, err);

  return results;
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="dark-content" />
      <SafeAreaView style={styles.container}>
        <Demo />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Demo() {
  const [tests, setTests] = useState<TestResult[] | null>(null);
  const [testError, setTestError] = useState<string | null>(null);
  const [password, setPassword] = useState('hunter2');
  const [encoded, setEncoded] = useState('');
  const [candidate, setCandidate] = useState('hunter2');
  const [verifyResult, setVerifyResult] = useState<string>('');
  const [timing, setTiming] = useState('');
  const [tick, setTick] = useState(0);

  // Spinner proving the JS thread stays responsive during async hashing.
  useEffect(() => {
    const id = setInterval(() => setTick((t) => (t + 1) % 4), 150);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    runSelfTests().then(setTests, (e) => setTestError(String(e)));
  }, []);

  const onHash = useCallback(async () => {
    const start = Date.now();
    const r = await hash(password);
    setTiming(`hash: ${Date.now() - start} ms (async)`);
    setEncoded(r.encodedHash);
    setVerifyResult('');
  }, [password]);

  const onVerify = useCallback(async () => {
    const start = Date.now();
    const ok = await verify(encoded, candidate);
    setTiming(`verify: ${Date.now() - start} ms`);
    setVerifyResult(ok ? '✅ match' : '❌ no match');
  }, [encoded, candidate]);

  const passed = tests?.filter((t) => t.ok).length ?? 0;

  return (
    <ScrollView contentContainerStyle={styles.content} testID="scroll">
      <Text style={styles.title}>react-native-nitro-argon2</Text>
      <Text style={styles.muted}>JS thread: {'|/-\\'[tick]}</Text>

      <Text style={styles.section}>Self-tests</Text>
      {testError && <Text style={styles.fail}>Crashed: {testError}</Text>}
      {!tests && !testError && <Text style={styles.muted}>Running…</Text>}
      {tests && (
        <Text
          testID="summary"
          style={passed === tests.length ? styles.pass : styles.fail}
        >
          {passed}/{tests.length} passed
        </Text>
      )}
      {tests?.map((t) => (
        <Text key={t.name} style={t.ok ? styles.row : styles.fail}>
          {t.ok ? '✓' : '✗'} {t.name}
        </Text>
      ))}

      <Text style={styles.section}>Try it</Text>
      <TextInput
        style={styles.input}
        value={password}
        onChangeText={setPassword}
        placeholder="Password"
        autoCapitalize="none"
      />
      <Button title="Hash" onPress={onHash} />
      {!!encoded && (
        <Text selectable style={styles.mono}>
          {encoded}
        </Text>
      )}
      <TextInput
        style={styles.input}
        value={candidate}
        onChangeText={setCandidate}
        placeholder="Password to verify"
        autoCapitalize="none"
      />
      <Button title="Verify" onPress={onVerify} disabled={!encoded} />
      {!!verifyResult && <Text style={styles.row}>{verifyResult}</Text>}
      {!!timing && <Text style={styles.muted}>{timing}</Text>}
    </ScrollView>
  );
}

function Button(props: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={props.onPress}
      disabled={props.disabled}
      style={[styles.button, props.disabled && styles.buttonDisabled]}
    >
      <Text style={styles.buttonText}>{props.title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  content: { padding: 20, gap: 8 },
  title: { fontSize: 22, fontWeight: '700' },
  section: { fontSize: 17, fontWeight: '600', marginTop: 16 },
  muted: { color: '#666' },
  row: { color: '#222' },
  pass: { color: '#1a7f37', fontWeight: '600' },
  fail: { color: '#cf222e', fontWeight: '600' },
  mono: { fontFamily: 'Menlo', fontSize: 12, color: '#333' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10 },
  button: {
    backgroundColor: '#0969da',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
