(function(){
  var S0 = JSON.parse(localStorage.getItem("mock")||"{}"); var M = window.__M = {users:S0.users||{}, me:S0.me||null, userCb:null, docCbs:{}, calls:[], admins:{}, code:"123456"};
  function save(){ localStorage.setItem("mock", JSON.stringify({users:M.users, me:M.me})); }
  function emit(uid){ save(); (M.docCbs[uid]||[]).forEach(function(cb){ cb(M.users[uid] ? JSON.parse(JSON.stringify(M.users[uid])) : null); }); }
  M.emit = emit;
  M.setUser = function(uid, patch){ M.users[uid] = Object.assign(M.users[uid]||{}, patch); setTimeout(function(){ emit(uid); }, 10); };
  M.login = function(uid, email){ M.me = {uid:uid, email:email, name:""}; save(); setTimeout(function(){ M.userCb && M.userCb(M.me); }, 10); };
  window.__accTest = true;
  window.__fbMock = localStorage.getItem("mockdown") ? undefined : {
    onUser: function(cb){ M.userCb = cb; setTimeout(function(){ cb(M.me); }, 10); },
    signInEmail: function(e, p){ if(p!=="goodpass1") return Promise.reject({code:"auth/invalid-credential"}); var uid = "u_"+e.split("@")[0]; M.login(uid, e); return Promise.resolve(); },
    signUpEmail: function(e, p, n){ var uid = "u_"+e.split("@")[0]; M.login(uid, e); return Promise.resolve(); },
    signInGoogle: function(){ M.login("u_g", "g@gmail.com"); return Promise.resolve(); },
    resetPw: function(){ return Promise.resolve(); },
    signOut: function(){ M.me = null; save(); setTimeout(function(){ M.userCb && M.userCb(null); }, 10); return Promise.resolve(); },
    watchMe: function(uid, cb){ (M.docCbs[uid] = M.docCbs[uid]||[]).push(cb); setTimeout(function(){ cb(M.users[uid] ? JSON.parse(JSON.stringify(M.users[uid])) : null); }, 10); return function(){ M.docCbs[uid] = (M.docCbs[uid]||[]).filter(function(x){ return x!==cb; }); }; },
    createMe: function(uid, o){ M.calls.push(["createMe", o]); M.setUser(uid, {email:o.email, name:o.name, until:0, deviceId:"", deviceName:"", disabled:false}); return Promise.resolve(); },
    isAdmin: function(uid){ return Promise.resolve(!!M.admins[uid]); },
    call: function(name, d){ M.calls.push([name, d]); var uid = M.me.uid, u = M.users[uid];
      if(name==="claimDevice"){ if(!u.deviceId){ M.setUser(uid, {deviceId:d.deviceId, deviceName:d.deviceName}); return Promise.resolve({ok:true}); } return Promise.resolve({ok:u.deviceId===d.deviceId}); }
      if(name==="sendTransferCode") return Promise.resolve({ok:true});
      if(name==="confirmTransfer"){ if(d.code!==M.code) return Promise.resolve({ok:false, err:"bad"}); M.setUser(uid, {deviceId:d.deviceId, deviceName:d.deviceName}); return Promise.resolve({ok:true}); }
      if(name==="deleteAccount"){ delete M.users[uid]; return Promise.resolve({ok:true}); }
      return Promise.reject({code:"not-found"}); },
    listUsers: function(){ return Promise.resolve(Object.keys(M.users).map(function(k){ var o = Object.assign({id:k, note:""}, M.users[k]); return o; })); },
    updateUser: function(id, p){ M.calls.push(["updateUser", id, p]); M.setUser(id, p); return Promise.resolve(); },
    listAlerts: function(){ return Promise.resolve([{id:"a1", email:"x@y.gr", n:4, month:"2026-12"}]); },
    ackAlert: function(){ return Promise.resolve(); }
  };
})();
