
(function(){
  var A=/^(않|없|아니|아닌|못)[가-힣]{0,5}$/;
  var B=/^[가-힣0-9ㆍ·£ ]{0,10}(지 않|지 못|할 수 없|수 없|이 없|가 없|은 없|는 없|필요 없|도 없|해서는 안|하면 안|면 안|되지 않|하지 않)[가-힣]{0,5}$/;
  var C=/^(제외|제외하고|제외한|불가능|에만|으로만|만이|만은|뿐|뿐이다|안 됨|안 되고|필요 없고|아니라|조차|않는 한|없을 것|않을 것|안 된다|안 돼)$/;
  var TAIL=/(않|없|못|안 되|안 됨|안 된)[가-힣]*$/;
  function mark(root){
    (root||document).querySelectorAll('.ko strong:not(.kw):not([data-ng])').forEach(function(s){
      var t=s.textContent.replace(/^[“”"]+|[“”"]+$/g,'').trim();
      if(t.length>16)return;
      if(A.test(t)||C.test(t)){s.classList.add('kw');return}
      if(!B.test(t))return;
      var tn=s.lastChild;while(tn&&tn.nodeType===1&&!tn.matches('sup'))tn=tn.lastChild;
      if(!tn||tn.nodeType!==3)return;var m=tn.data.match(TAIL);if(!m)return;
      var rest=tn.splitText(m.index);var sp=document.createElement('span');sp.className='ng';rest.replaceWith(sp);sp.append(rest);s.dataset.ng='1';
    });
  }
  var q=0;new MutationObserver(function(){if(!q){q=1;setTimeout(function(){q=0;mark()},120)}}).observe(document.body,{childList:true,subtree:true});
  mark();setTimeout(mark,3000);
})();
