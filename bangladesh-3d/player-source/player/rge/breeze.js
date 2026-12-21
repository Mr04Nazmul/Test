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
