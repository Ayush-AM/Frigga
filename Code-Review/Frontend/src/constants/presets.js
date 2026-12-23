export const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', ext: 'js' },
  { id: 'typescript', label: 'TypeScript', ext: 'ts' },
  { id: 'jsx', label: 'React JSX', ext: 'jsx' },
  { id: 'python', label: 'Python', ext: 'py' },
  { id: 'java', label: 'Java', ext: 'java' },
  { id: 'sql', label: 'SQL', ext: 'sql' },
]

export const CODE_PRESETS = [
  {
    id: 'async-bug',
    label: 'Async Fetch Bug',
    language: 'javascript',
    code: `function getUserOrders(userId) {
  let orders = fetch('/api/orders?user=' + userId)
    .then(res => res.json());

  if (orders.length === 0) {
    return "No orders found";
  }
  return orders;
}`,
  },
  {
    id: 'security-injection',
    label: 'Auth & Query Risk',
    language: 'javascript',
    code: `app.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const query = "SELECT * FROM users WHERE email = '" + email + "' AND password = '" + password + "'";
  const user = await db.execute(query);

  if (user) {
    res.send({ token: Buffer.from(email).toString('base64'), user });
  } else {
    res.send("Invalid login");
  }
});`,
  },
  {
    id: 'perf-loop',
    label: 'O(n²) Bottleneck',
    language: 'python',
    code: `def find_duplicate_emails(users, archived_users):
    duplicates = []
    for u in users:
        for a in archived_users:
            if u["email"].lower() == a["email"].lower():
                if u["email"] not in duplicates:
                    duplicates.append(u["email"])
    return duplicates`,
  },
  {
    id: 'react-anti-pattern',
    label: 'React State Pitfall',
    language: 'jsx',
    code: `function LiveCounter({ initialCount }) {
  const [count, setCount] = useState(initialCount);

  useEffect(() => {
    setInterval(() => {
      setCount(count + 1);
    }, 1000);
  }, []);

  return <button onClick={() => setCount(count + 1)}>Count: {count}</button>;
}`,
  },
]
