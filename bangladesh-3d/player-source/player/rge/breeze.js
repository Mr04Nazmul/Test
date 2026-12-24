// Bind-space masks for both resolutions of the Blue Shirt avatar.
export function styleBlue(shader, gust) {
  shader.uniforms.breeze={value:gust}
  shader.vertexShader='uniform vec3 breeze; varying float tailoring;\n'+shader.vertexShader
    .replace('#include <beginnormal_vertex>',`
      #include <beginnormal_vertex>
      float h=position.y;
      tailoring=smoothstep(.108,.16,h)*(1.-smoothstep(.70,.817,h));
      float thigh=smoothstep(.30,.73,h);
      vec2 center=vec2(sign(position.x)*(.132-.038*thigh),-.06+.041*thigh);
      vec2 radii=vec2(.070+.021*thigh,.069+.034*thigh);
      vec2 radial=(position.xz-center)/radii;
      vec2 outward=radial/max(length(radial),.001);
      vec3 pressed=normalize(vec3(outward.x/radii.x,.01,outward.y/radii.y));
      objectNormal=normalize(mix(objectNormal,pressed,.90*tailoring));
    `)
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      transformed.xz=mix(position.xz,center+outward*radii,.88*tailoring);
      float hair=smoothstep(1.612,1.689,h-.22*max(position.z,0.));
      float wave=sin(37.*position.x+23.*position.z-9.*breeze.z);
      transformed.x+=hair*(breeze.x+breeze.y*wave);
      transformed.y+=hair*abs(breeze.x)*(.30+.23*wave);
      transformed.z-=hair*breeze.y*(1.+wave);
      // The shirt and body share vertices. Pin the torso and waistband.
      float hem=smoothstep(.870,.884,h)*(1.-smoothstep(.884,.934,h));
      float arm=abs(position.x);
      float sleeve=smoothstep(.235,.275,arm)*(1.-smoothstep(.275,.305,arm));
      float angle=atan(position.x,position.z);
      float u=fract(angle*.15915494+.5)*16.;
      int j=int(floor(u));
      float r=mix(ripples[j],ripples[(j+1)%16],fract(u));
      // Local folds only, no lateral translation of the waist.
      float fold=clamp(.68*r+abs(breeze.x)*(.13+.12*wave),-.001,.006);
      transformed.xz+=hem*vec2(sin(angle),cos(angle))*fold;
      transformed.y+=hem*abs(breeze.x)*(.075+.065*wave);
      transformed.xyz+=sleeve*normal*clamp(.5*fold,-.0005,.003);
    `)
  shader.fragmentShader='varying float tailoring;\n'+shader.fragmentShader
    .replace('#include <map_fragment>',`
      #include <map_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.034,.030,.028),tailoring*.79);
    `).replace('#include <normal_fragment_maps>',`
      vec3 clothNormal=normal;
      #include <normal_fragment_maps>
      normal=normalize(mix(normal,clothNormal,tailoring*.94));
    `)
}

// Hair of the navy figure. How freely each point moves comes with the model.
// Locks travel together, so that the cut keeps its shape in the wind.
export function styleHair(shader, gust) {
  shader.uniforms.breeze={value:gust}
  shader.vertexShader='uniform vec3 breeze;\nattribute float _hair;\n'+shader.vertexShader
    .replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float wave=sin(14.*position.x+11.*position.z-7.*breeze.z);
      float loose=_hair*_hair;
      transformed.x+=loose*(.30*breeze.x+.45*breeze.y*wave);
      transformed.y+=loose*abs(breeze.x)*(.08+.06*wave);
      transformed.z-=loose*.4*breeze.y*(1.+wave);
    `)
}

// A picture made of many small pieces. Far away the small copies of it mix
// neighbouring pieces, and pale lines appear along every seam. So never go
// below a quarter of its size, and take several samples instead.
export function fineMap(shader) {
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    #ifdef USE_MAP
      vec2 du=dFdx(vMapUv),dv=dFdy(vMapUv),size=vec2(textureSize(map,0));
      float wide=max(length(du*size),length(dv*size));
      float level=clamp(log2(max(wide*.5,1.)),0.,2.);
      vec4 fine=.4*textureLod(map,vMapUv,level)
        +.15*(textureLod(map,vMapUv+.13*du+.3*dv,level)+textureLod(map,vMapUv-.13*du-.3*dv,level)
        +textureLod(map,vMapUv+.3*du-.13*dv,level)+textureLod(map,vMapUv-.3*du+.13*dv,level));
      // Village sun is far brighter than the room he was pictured in. Deeper
      // colours keep the folds of the shirt and the beige of the trousers.
      fine.rgb=max(mix(vec3(dot(fine.rgb,vec3(.3,.59,.11))),fine.rgb,1.18),0.);
      diffuseColor*=fine;
    #endif
  `).replace('#include <lights_physical_fragment>',`
    #include <lights_physical_fragment>
    // Cotton and skin, not plastic: the sky must not lie on them like a film.
    material.specularColor*=.35;
  `)
}
