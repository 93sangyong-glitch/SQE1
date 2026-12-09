
(async () => { try { const S = window.SQE; if (!S) return; await S.ready; if (!document.body.classList.contains('kr')) await S.fillAll(true); } catch (e) {} })();
