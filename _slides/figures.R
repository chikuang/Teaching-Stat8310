library(ggplot2)
# Teaching figures for the book and HTML lectures. Run from _slides.
dir.create("../lectures/figures", showWarnings = FALSE)
blue <- "#0039A6"; teal <- "#007366"; rust <- "#AC401D"
ink <- "#163859"; grid <- "#D8E4F2"; pale <- "#D6E8FF"
# Keep legends inside the exported figure so they survive zoom and PDF export.
item <- function(label, colour=blue, style="solid") list(label=label, colour=colour, style=style)
keys <- list(
  likelihood=list(item("Likelihood"), item("Rates 0.2 and 0.5",rust,"dashed")),
  update=list(item("2 of 10 passed"),item("3 of 11 passed",teal,"dashed"), item("Means",ink,"dotted")),
  counts=list(item("3 or more",blue,"bar"),item("Below 3","#91A7C1","bar"),item("Cutoff",rust,"dashed")),
  tail=list(item("Below 2","#9AAFC7","bar"),item("Exactly 2",blue,"bar"),item("Above 2",teal,"bar")),
  graduates=list(item("Quartiles 1–3",teal,"bar"),item("Top quartile",blue,"bar")),
  quantile=list(item("Cumulative probability"),item("50% cutoff",rust,"dashed"),item("Values at 1 and 2",rust,"dot")),
  defect=list(item("Prior",teal,"bar"),item("After one defect",blue,"bar")),
  happiness=list(item("Posterior"),item("Central 95%",pale,"bar"),item("Endpoints",rust)),
  "four-trials"=list(item("0 or 1 pass",blue,"bar"),item("2 to 4 passes",teal,"bar")),
  exposure=list(item("Posterior after 9 arrivals in 4 hours"),item("Prior",teal,"dashed")),
  mcse=list(item("Monte Carlo standard error"),item("Two sample sizes",rust,"dot")),
  pairs=list(item("Mean rates",blue,"bar"),item("Individual counts",teal,"bar")),
  grid=list(item("Darker contours indicate higher density"),item("Sample mean",rust,"dotted")),
  precision=list(item("Mean fixed at 1.80"),item("Mean fixed at 1.95",teal,"dashed")),
  sweep=list(item("Posterior contours"),item("Gibbs updates",rust,"path")),
  "gamma-tail"=list(item("Posterior"),item("Rate below 2.8",pale,"bar"),item("Cutoff",rust,"dashed")),
  "jags-spread"=list(item("Posterior rate",blue,"bar"),item("Predictive count",teal,"bar")),
  ess=list(item("Effective sample size"),item("Correlations 0.5 and 0.9",rust,"dot")),
  occupancy=list(item("Single chain",blue,"bar"),item("Pooled",teal,"bar"),item("Target fraction",rust,"dashed")),
  scores=list(item("Equal density"),item("Conditional mean",teal,"dashed"),item("Centre",rust,"dot")),
  conditional=list(item("First score = 60"),item("Marginal",teal,"dashed"),item("Means",ink,"dotted")),
  impute=list(item("Simulated score",blue,"dot"),item("Mean imputation",rust,"dashed")),
  ridge=list(item("Ridge slope"),item("Slope halved",rust,"dot"),item("Penalty = 10",rust,"dotted")),
  intervals=list(item("95% interval for mean",blue,"path"),item("95% prediction interval",teal,"path")),
  contrast=list(item("Correlation 0.8"),item("Independent coefficients",teal,"dashed")),
  gp=list(item("Mean",blue,"path"),item("95% band",pale,"bar"),item("Observation",rust,"dot"))
)
# Use one ggplot2 colour guide for all line, point and fill layers, even
# where the same hue occurs in both a curve and a reference mark.
chart <- function(id,x,y,xl,yl,xt=pretty(x,4),yt=pretty(y,4),labels=xt) {
  k <- keys[[id]]
  stopifnot(length(k)>0)
  lab <- vapply(k, function(i) i$label, "")
  cols <- vapply(k,function(i) i$colour,"")
  types <- vapply(k,function(i) i$style,"")
  lt <- c(solid=1,dashed=2,dotted=3,bar=0,dot=0,path=1)[types]
  pt <- c(solid=NA,dashed=NA,dotted=NA,bar=15,dot=16,path=16)[types]
  # The key has its own scale so reference marks do not change the data range.
  guide <- data.frame(label=rep(lab,each=2),x=rep(x,length(lab)),y=y[1])
  ggplot() +
    geom_line(data=guide,aes(x,y,colour=label,group=label),alpha=0) +
    geom_point(data=guide,aes(x,y,colour=label),alpha=0) +
    scale_colour_manual(name=NULL,values=setNames(cols,lab),breaks=lab,
      guide=guide_legend(nrow=1,override.aes=list(alpha=1,linetype=c("blank","solid","22","dotted")[unname(lt)+1],
        shape=unname(pt),size=ifelse(types=="bar",6.2,4.6),linewidth=1.4))) +
    scale_x_continuous(name=xl,breaks=xt,labels=labels) +
    scale_y_continuous(name=yl,breaks=yt) +
    coord_cartesian(xlim=x,ylim=y,expand=FALSE) +
    theme_minimal(base_size=17) +
    theme(text=element_text(colour=ink),axis.text=element_text(size=15,colour=ink),
          axis.title=element_text(size=17,face="bold"),axis.title.x=element_text(margin=margin(t=8)),
          axis.title.y=element_text(margin=margin(r=8)),axis.line=element_line(colour="#8CA9C8"),
          panel.grid.minor=element_blank(),panel.grid.major.x=element_blank(),
          panel.grid.major.y=element_line(colour=grid,linewidth=.55),
          legend.position="top",legend.text=element_text(size=15),legend.key.width=grid::unit(31,"pt"),
          legend.margin=margin(2,0,6,0),legend.box.spacing=grid::unit(11,"pt"),
          plot.margin=margin(5,16,9,8))
}
save_plot <- function(id,p){
  ggsave(paste0("../lectures/figures/",id,".png"),p,device=ragg::agg_png,
         width=1350,height=865,units="px",dpi=145,bg="white")
}
label <- function(x,y,txt,col=ink,bold=TRUE,size=5.7,hjust=.5,vjust=.5) {
  annotate("text",x=x,y=y,label=txt,colour=col,size=size,
           fontface=if(bold)"bold" else "plain",hjust=hjust,vjust=vjust)
}
mark <- function(x,y,txt,col=blue,hjust=.5,vjust=-.92) {
  list(annotate("point",x=x,y=y,shape=21,fill=col,colour="white",size=5,stroke=1),
       label(x,y,txt,col,hjust=hjust,vjust=vjust))
}
bars <- function(x,y,cols,labels) {
  data <- data.frame(x,y,labels)
  list(geom_col(data=data,aes(x,y),width=.68,fill=rep_len(cols,length(x))),
       geom_text(data=data,aes(x,y,label=labels),colour=ink,vjust=-.62,size=5.3,fontface="bold"))
}
line <- function(x,y,col=blue,lt=1,width=1.7) {
  geom_path(data=data.frame(x,y),aes(x,y),colour=col,linewidth=width,linetype=lt)
}
rule <- function(x,y,xend,yend,lt=2,col=rust) {
  annotate("segment",x=x,y=y,xend=xend,yend=yend,colour=col,linetype=lt,linewidth=1.15)
}
pair <- function(x,a,b) list(line(x,b,teal,2),line(x,a))
shade <- function(x,y,between) {
  geom_ribbon(data=data.frame(x=x[between],y=y[between]),aes(x=x,ymin=0,ymax=y),fill=pale)
}
x <- seq(0,1,length.out=2001)
# 1–2. Compare two rates for fixed data and update after one more pass.
L <- function(t) dbinom(2,10,t)
stopifnot(round(L(.2)/L(.5),2)==6.87)
save_plot("likelihood",
  chart("likelihood",c(0,1),c(0,.375),"Proposed pass probability","Chance of 2 passes",seq(0,1,.2),seq(0,.3,.1)) +
  line(x,L(x)) + rule(c(.2,.5),0,c(.2,.5),L(c(.2,.5))) +
  mark(.2,L(.2),"0.3020") + mark(.5,L(.5),"0.0439",rust,-.17,.5))
save_plot("update",
  chart("update",c(0,1),c(0,4),"Pass probability","Posterior density",seq(0,1,.2),0:4) +
  pair(x,dbeta(x,3,9),dbeta(x,4,9)) +
  rule(c(.25,4/13),0,c(.25,4/13),c(dbeta(.25,3,9),dbeta(4/13,4,9)),3,c(blue,teal)) +
  label(.73,2.4,"Mean after one more pass",bold=FALSE,size=5.3) + label(.73,2,"0.250  →  0.308"))
# 3–4. Logical tests and the binomial right tail.
y <- c(3,2,4,1,3)
save_plot("counts",chart("counts",c(.4,5.6),c(0,4.75),"Position in the vector","Events",1:5,0:4) +
  bars(1:5,y,ifelse(y>=3,blue,"#91A7C1"),ifelse(y>=3,"TRUE","FALSE")) +
  geom_hline(yintercept=3,colour=rust,linetype=2,linewidth=1))
k <- 0:10
save_plot("tail",chart("tail",c(-.6,10.6),c(0,.38),"Number of passes","Probability",k,seq(0,.3,.1)) +
  bars(k,dbinom(k,10,.2),c(rep("#9AAFC7",2),blue,rep(teal,8)),c("","","0.302",rep("",8))) +
  label(7.2,.28,"2 or more",teal) + label(7.2,.236,"Total = 0.624",bold=FALSE))
# 5–7. Count the denominator, invert a CDF and update a shared rate.
save_plot("graduates",chart("graduates",c(.4,4.6),c(0,65),"Income quartile (100 in each)","Graduates",1:4,seq(0,60,15)) +
  bars(1:4,c(11,19,31,53),c(rep(teal,3),blue),c(11,19,31,53)) + label(1.86,53,"114 graduates in total"))
k <- 0:6; Fk <- pbinom(k,10,.2)
save_plot("quantile",chart("quantile",c(-.6,6.6),c(0,1.08),"Number of passes","Cumulative probability",k,seq(0,1,.25)) +
  geom_step(data=data.frame(x=c(-.6,k,6.6),y=c(0,Fk,Fk[7])),aes(x,y),linewidth=1.55,colour=blue) +
  annotate("point",x=k,y=Fk,colour=blue,size=3.2) +
  rule(-.6,.5,2,.5) + rule(2,0,2,Fk[3]) +
  mark(1,Fk[2],"0.376",rust,1.2,.5) + mark(2,Fk[3],"0.678",rust,1.2,.5) +
  label(4.3,.3,"Median = 2"))
save_plot("defect",chart("defect",c(0,4),c(0,1.12),"Possible batch defect rate","Probability of batch type",c(1,3),seq(0,1,.25),c("10%","90%")) +
  bars(c(.63,1.37,2.63,3.37),c(.5,.1,.5,.9),c(teal,blue),c(".50",".10",".50",".90")))
# 8–10. Three conjugate updates.
ci <- qbeta(c(.025,.975),119,12)
z <- sort(c(seq(.78,1,length.out=1001),ci)); f <- dbeta(z,119,12)
save_plot("happiness",chart("happiness",c(.78,1),c(0,19),"Population proportion","Posterior density",seq(.8,1,.05),seq(0,15,5)) +
  shade(z,f,z>=ci[1]&z<=ci[2]) + line(z,f) + rule(ci,0,ci,dbeta(ci,119,12),1) +
  label(.831,15,"Central 95%",blue) + label(.831,13,"0.854 to 0.951",bold=FALSE))
k <- 0:4; pred <- choose(4,k)*beta(k+3,13-k)/beta(3,9)
stopifnot(abs(sum(pred)-1)<1e-9)
save_plot("four-trials",chart("four-trials",c(-.6,4.6),c(0,.46),"Passes in four future trials","Predictive probability",k,seq(0,.4,.1)) +
  bars(k,pred,c(blue,blue,teal,teal,teal),sprintf("%.3f",pred)))
z <- seq(.001,7,length.out=1001)
save_plot("exposure",chart("exposure",c(0,7),c(0,.8),"Arrivals per hour","Density",0:7,seq(0,.8,.2)) +
  pair(z,dgamma(z,11,rate=5),dgamma(z,2,rate=1)))
# 11–12. Simulation error and paired predictions.
s <- 400:10500
save_plot("mcse",chart("mcse",c(0,10500),c(0,.026),"Independent draws","Standard error",seq(0,10000,2500),seq(0,.025,.005)) +
  line(s,.5/sqrt(s)) + mark(2500,.01,"0.010",rust) + mark(10000,.005,"0.005",rust))
set.seed(8310)
u <- rgamma(10000,219,rate=112); v <- rgamma(10000,68,rate=45)
delta <- rpois(10000,u)-rpois(10000,v)
freq <- function(d) c(mean(d>0),mean(d==0),mean(d<0))
vals <- as.vector(rbind(freq(u-v),freq(delta)))
save_plot("pairs",chart("pairs",c(0,6),c(0,1.14),"Group 1 compared with group 2","Fraction of pairs",c(1,3,5),seq(0,1,.25),c("Higher","Equal","Lower")) +
  bars(c(.63,1.37,2.63,3.37,4.63,5.37),vals,c(blue,teal),sprintf("%.4f",vals)))

# 13–15. Midge measurements and the actual two-step Gibbs updates.
y <- c(1.64,1.70,1.72,1.74,1.82,1.82,1.82,1.90,2.08)
prec.rate <- function(m) .005+sum((y-m)^2)/2
mu <- seq(1.62,2.02,length.out=221); prec <- seq(1,150)
logpost <- outer(mu,prec,function(m,t) dnorm(m,1.9,.95,log=TRUE)+dgamma(t,.5,rate=.005,log=TRUE)+4.5*log(t)-t*(sum((y-mean(y))^2)+9*(m-mean(y))^2)/2)
w <- exp(logpost-max(logpost))
surface <- function(id){
  pts <- expand.grid(mu=mu,precision=prec)
  pts$weight <- as.vector(w)
  levels <- c(.045,.12,.3,.6,.9)
  chart(id,range(mu),c(0,150),"Population mean","Precision",seq(1.65,2,.05),seq(0,150,30)) +
    geom_contour(data=pts,aes(mu,precision,z=weight,alpha=after_stat(level)),
                 breaks=levels,linewidth=1,colour=blue) +
    scale_alpha_continuous(range=c(.35,1),guide="none")
}
save_plot("grid",surface("grid") + geom_vline(xintercept=mean(y),linetype=3,colour=rust,linewidth=1) +
  label(1.697,128,"Sample mean",rust) + label(1.697,114,"1.804",rust,FALSE))
z <- seq(0,200,length.out=1500)
save_plot("precision",chart("precision",range(z),c(0,.038),"Precision","Conditional density",seq(0,200,40),seq(0,.03,.01)) +
  pair(z,dgamma(z,5,rate=prec.rate(1.8)),dgamma(z,5,rate=prec.rate(1.95))))
set.seed(8310)
t <- 100; m <- 1.65
path.m <- m; path.t <- t
for(i in 1:3){
  v <- 1/(1/.95^2+9*t)
  m <- rnorm(1,v*(1.9/.95^2+t*sum(y)),sqrt(v))
  path.m <- c(path.m,m,m); path.t <- c(path.t,t,t <- rgamma(1,5,rate=prec.rate(m)))
}
save_plot("sweep",surface("sweep") + line(path.m,path.t,rust) +
  annotate("point",x=path.m,y=path.t,shape=21,fill=rust,colour="white",size=4.3) +
  label(path.m[1],111,"Start",rust) + label(1.954,125,"1   Mean",rust) + label(1.954,111,"2   Precision",rust))
# 16–17. Exact benchmarks for JAGS.
z <- seq(0,5,length.out=2001)
f <- dgamma(z,15,rate=6)
save_plot("gamma-tail",chart("gamma-tail",range(z),c(0,.76),"Rate per interval","Posterior density",0:5,seq(0,.6,.2)) +
  shade(z,f,z<=2.8) + line(z,f) + rule(2.8,0,2.8,dgamma(2.8,15,rate=6)) +
  label(1,.55,"Area = 0.703",blue) + label(3.52,.49,"Cut at 2.8",rust))
spread <- sqrt(c(15/36,2.5+15/36))
save_plot("jags-spread",chart("jags-spread",c(.3,2.7),c(0,2.1),"Monitored quantity","Standard deviation",1:2,seq(0,2,.5),c("Rate","Future count")) +
  bars(1:2,spread,c(blue,teal),sprintf("%.3f",spread)))
# 18–19. Analytic precision and chain occupancy.
rho <- seq(0,.99,.001)
save_plot("ess",chart("ess",c(0,1),c(0,4150),"Lag-one correlation","Effective draws",seq(0,1,.2),seq(0,4000,1000)) +
  line(rho,3800*(1-rho)/(1+rho)) + mark(.5,3800/3,"1,267",rust,-.15,-.4) + mark(.90,200,"200",rust) +
  label(.69,3400,"3,800 retained draws",blue))
save_plot("occupancy",chart("occupancy",c(.4,3.6),c(0,1.03),"Two equal-length chains","Fraction in left component",1:3,seq(0,1,.25),c("Chain 1","Chain 2","Pooled")) +
  bars(1:3,c(.85,.05,.45),c(blue,blue,teal),c("85%","5%","")) + label(3,.535,"45%") +
  geom_hline(yintercept=.45,linetype=2,colour=rust,linewidth=1) + label(2.33,.355,"Target",rust))
# 20–22. Marginal and conditional scores.
x <- seq(5,92,length.out=201); y <- seq(5,103,length.out=201)
S <- matrix(c(180,95,95,240),2)
scores <- expand.grid(x=x,y=y)
scores$distance <- mahalanobis(scores,c(48,54),S)
save_plot("scores",chart("scores",range(x),range(y),"First score","Second score",seq(20,80,20),seq(20,100,20)) +
  geom_contour(data=scores,aes(x,y,z=distance),breaks=(1:3)*2,colour=blue,linewidth=1.1) +
  line(x,54+95/180*(x-48),teal,2,1.2) + mark(48,54,"(48, 54)",rust))
x <- seq(0,119,length.out=1001)
m <- 54+95/180*(60-48); s <- sqrt(240-95^2/180)
save_plot("conditional",chart("conditional",range(x),c(0,.039),"Second score","Density",seq(0,100,20),seq(0,.03,.01)) +
  pair(x,dnorm(x,m,s),dnorm(x,54,sqrt(240))) +
  rule(c(m,54),0,c(m,54),c(dnorm(m,m,s),dnorm(54,54,sqrt(240))),3,c(blue,teal)))
set.seed(8310)
impute <- rnorm(18,m,s)
save_plot("impute",chart("impute",c(.5,18.5),range(c(15,100,impute)),"Repeated completion of one row","Second score",c(1,5,10,15,18),seq(20,100,20)) +
  geom_hline(yintercept=m,linetype=2,colour=rust,linewidth=1.2) +
  annotate("point",x=1:18,y=impute,size=4.2,colour=blue))
# 23–24. Shrinkage and predictive uncertainty.
z <- seq(0,50,length.out=501)
save_plot("ridge",chart("ridge",range(z),c(0,2.25),"Ridge penalty","Estimated slope",seq(0,50,10),seq(0,2,.5)) +
  line(z,20/(10+z)) + rule(10,0,10,1,3) + mark(10,1,"Half the original slope",rust,-.08,.5) +
  label(28,1.85,"Unpenalized slope = 2"))
intervals <- chart("intervals",c(5.25,18.75),c(.1,2.72),"Response at the same predictor value","",seq(6,18,2),numeric(0))
for(i in 1:2){
  h <- 1.96*c(2.5,1.5)[i]; x <- c(12-h,12+h); col <- c(teal,blue)[i]
  intervals <- intervals + line(x,c(i,i),col,width=2.2) +
    rule(x,i-.08,x,i+.08,1,col) + annotate("point",x=12,y=i,colour=col,size=5) +
    label(x,i-.19,sprintf("%.2f",x),col) + label(12,i+.23,c("New observation","Conditional mean")[i],col)
}
save_plot("intervals",intervals)
# 25–26. Correlated coefficients and one-point Gaussian process prediction.
x <- seq(-5,5,length.out=1001)
save_plot("contrast",chart("contrast",range(x),c(0,.85),"First coefficient minus second","Density",seq(-4,4,2),seq(0,.8,.2)) +
  pair(x,dnorm(x,sd=sqrt(.4)),dnorm(x,sd=sqrt(2))))
x <- seq(-3.5,3.5,length.out=1001); k <- exp(-x^2/2)
m <- 2*k/1.25; h <- qnorm(.975)*sqrt(1-k^2/1.25)
save_plot("gp",chart("gp",range(x),c(-2.2,3.55),"Input","Latent signal",-3:3,-2:3) +
  geom_ribbon(data=data.frame(x,lo=m-h,hi=m+h),aes(x=x,ymin=lo,ymax=hi),fill=pale) +
  line(x,m) + mark(0,2,"Observed 2",rust,-.12,.5) +
  mark(1,2*exp(-.5)/1.25,"0.970",blue,1.14,1.0) + label(-2,2.8,"Pointwise 95% band",blue))
