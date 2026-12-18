// Ecrã 01 - Login e registo (login.html e registo.html usam este ficheiro)
const aviso = document.getElementById('aviso');
const formLogin = document.getElementById('form-login');
const formRegisto = document.getElementById('form-registo');

const EMAIL_IPVC = /^[^\s@]+@([a-z0-9-]+\.)*ipvc\.pt$/i;

// Depois de entrar volta à página que a pessoa tentou abrir (só páginas da própria app)
function destinoDepoisDeEntrar() {
  const voltar = new URLSearchParams(location.search).get('voltar') || '';
  return /^[a-z]+\.html(\?.*)?$/.test(voltar) && !PAGINAS_PUBLICAS.some((p) => voltar.startsWith(p))
    ? voltar
    : 'index.html';
}

// Já com sessão iniciada não faz sentido ver o login
if (lerSessao()) location.replace(destinoDepoisDeEntrar());

async function entrar(caminho, corpo, botao) {
  esconderAviso(aviso);
  botao.disabled = true;
  try {
    const sessao = await api(caminho, { metodo: 'POST', corpo });
    guardarSessao(sessao);
    location.replace(destinoDepoisDeEntrar());
  } catch (erro) {
    mostrarAviso(aviso, erro.message, 'erro');
    botao.disabled = false;
  }
}

formLogin?.addEventListener('submit', (e) => {
  e.preventDefault();
  const email = formLogin.email.value.trim();
  const password = formLogin.password.value;
  if (!email || !password) return mostrarAviso(aviso, 'Indica o email e a password.', 'erro');
  entrar('/auth/login', { email, password }, formLogin.querySelector('button'));
});

if (formRegisto) {
  // Curso e ano só fazem sentido para estudantes
  const camposEstudante = document.getElementById('campos-estudante');
  formRegisto.tipo.addEventListener('change', () => {
    camposEstudante.hidden = formRegisto.tipo.value !== 'estudante';
  });

  formRegisto.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = formRegisto;
    const nome = f.nome.value.trim();
    const email = f.email.value.trim();

    // Mesmas regras que o backend, para avisar logo sem ir ao servidor
    if (nome.length < 2) return mostrarAviso(aviso, 'O nome tem de ter pelo menos 2 letras.', 'erro');
    if (!EMAIL_IPVC.test(email)) return mostrarAviso(aviso, 'Usa o teu email do IPVC (termina em ipvc.pt).', 'erro');
    if (f.password.value.length < 8) return mostrarAviso(aviso, 'A password tem de ter pelo menos 8 caracteres.', 'erro');
    if (f.password.value !== f.password2.value) return mostrarAviso(aviso, 'As passwords não são iguais.', 'erro');

    const corpo = { nome, email, password: f.password.value, tipo: f.tipo.value };
    if (f.tipo.value === 'estudante') {
      if (f.curso.value.trim()) corpo.curso = f.curso.value.trim();
      if (f.ano.value) corpo.ano = Number(f.ano.value);
    }
    entrar('/auth/registo', corpo, f.querySelector('button'));
  });
}
