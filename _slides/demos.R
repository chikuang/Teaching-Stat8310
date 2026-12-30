# Pre-render every slider position with ggplot2 for static hosting and offline use.
library(ggplot2)
blue <- "#0039A6"; teal <- "#007366"; rust <- "#AC401D"; ink <- "#163859"
frame <- function(xlab,ylab,xrange,yrange,xt=seq(xrange[1],xrange[2],length.out=3),
                  yt=seq(yrange[1],yrange[2],length.out=3),xlabels=xt) {
  ggplot() + labs(x=xlab,y=ylab,colour=NULL,linetype=NULL,fill=NULL) +
    scale_x_continuous(breaks=xt,labels=xlabels) +
    scale_y_continuous(breaks=yt,labels=function(y) round(y,2)) +
    coord_cartesian(xlim=xrange,ylim=yrange,expand=FALSE,clip="on") +
    theme_minimal(base_size=16) +
    theme(panel.grid.minor=element_blank(),panel.grid.major.x=element_blank(),
          panel.grid.major.y=element_line(colour="#CFDEEE"),
          axis.text=element_text(colour=ink,size=13),axis.title=element_text(colour=ink,size=14),
          axis.line=element_line(colour="#98B4CE"),
          legend.position="top",legend.text=element_text(colour=ink,size=14),
          legend.key.width=grid::unit(26,"pt"),legend.box.spacing=grid::unit(4,"pt"),
          legend.margin=margin(1,0,3,0),legend.spacing.x=grid::unit(12,"pt"),
          plot.margin=margin(6,16,5,2))
}
trace_layer <- function(x,y,label,width=1.1){
  geom_path(data=data.frame(x,y,series=label),aes(x,y,colour=series,linetype=series),
            linewidth=width,lineend="round")
}
dot_layer <- function(x,y,label) {
  geom_point(data=data.frame(x,y,series=label),aes(x,y,colour=series),size=3.6)
}
key <- function(labels,colours,types) {
  # Share one legend for line and point layers, in teaching order.
  list(scale_colour_manual(values=setNames(colours,labels),breaks=labels),
       scale_linetype_manual(values=setNames(types,labels),breaks=labels,guide="none"),
       guides(colour=guide_legend(override.aes=list(
         linetype=c("blank","solid","22")[types+1],linewidth=1.1))))
}
# Fixed pseudo-random inputs keep simulation paths comparable between settings.
seed <- 8310
u <- function(){seed <<- (seed*16807) %% 2147483647; seed/2147483647}
z <- function() sqrt(-2*log(u()))*cos(2*pi*u())
draws <- replicate(1000,sum(replicate(136,z())^2)/90)
means <- cumsum(draws)/seq_along(draws)
rnd <- replicate(600,z())
sliders <- list(
  beta=list("Prior shape a = b",1,35,1,1),
  survey=list("Share in the top group",.05,.85,.05,.25),
  monte=list("Number of draws",10,1000,10,100),
  gibbs=list("Correlation",0,.99,.01,.65),
  acf=list("Lag-one correlation",0,.98,.01,.6),
  normal=list("Correlation",-.95,.95,.05,.5),
  ridge=list("Ridge penalty",0,50,1,10),
  kernel=list("Length scale",.2,3,.1,1)
)
make_plot <- function(id,a){
  if(id=="beta"){
    x <- seq(0,1,length.out=401)
    prior <- sprintf("Prior  Beta(%d, %d)",a,a)
    post <- sprintf("Posterior  Beta(%d, %d)",a+2,a+8)
    p <- frame("Success probability","Density",c(0,1),c(0,8),seq(0,1,.25),seq(0,8,2)) +
      trace_layer(x,dbeta(x,a,a),prior,1.25) +
      trace_layer(x,dbeta(x,a+2,a+8),post,1.25) +
      key(c(prior,post),c(teal,blue),c(2,1))
    output <- sprintf("Prior mean = 0.500\nPosterior mean = %.3f",(a+2)/(2*a+10))
    alt <- paste(prior,"and",post,"after 2 successes in 10 trials.")
  } else if(id=="survey"){
    both <- c(c(.11,.19,.31)*(1-a)/3,.53*a)
    prob <- sum(both)
    d <- data.frame(group=1:4,height=both/prob,kind=c(rep("Income groups 1–3",3),"Top group"))
    p <- frame("Income group, lowest to highest","Probability given a degree",c(.5,4.5),c(0,1.08),1:4,c(0,.5,1),paste0("H",1:4)) +
      geom_col(data=d,aes(group,height,fill=kind),width=.6) +
      geom_text(data=d,aes(group,height,label=sprintf("%.3f",height)),vjust=-.4,size=4.6,colour=ink) +
      scale_fill_manual(values=c("#80AFDC",blue))
    output <- sprintf("P(degree) = %.3f\nP(top group | degree) = %.3f",prob,both[4]/prob)
    alt <- paste("Degree holders by income group, from lowest to highest:",paste(round(d$height,3),collapse=", "))
  } else if(id=="monte"){
    i <- seq_len(a); ref <- 68/45
    span <- max(.04,abs(means[i]-ref))*1.1
    p <- frame("Independent draws","Running mean",c(0,a),ref+c(-1,1)*span) +
      trace_layer(c(0,a),c(ref,ref),"Exact mean (68/45)") +
      trace_layer(i,means[i],"Running mean",.72) +
      key(c("Running mean","Exact mean (68/45)"),c(blue,rust),c(1,2))
    output <- sprintf("Estimate = %.4f\nExact mean = 1.5111\nTrue MCSE = %.4f",means[a],sqrt(68/a)/45)
    alt <- "Running Monte Carlo mean in blue against the dashed exact posterior mean."
  } else if(id=="acf"){
    x <- numeric(201); x[1] <- rnd[1]
    for(i in 2:201)x[i] <- a*x[i-1]+sqrt(1-a^2)*rnd[i]
    p <- frame("Iteration","Value",c(0,200),c(-4,4)) +
      trace_layer(1:200,x[-1],"Simulated AR(1) values",.8) +
      key("Simulated AR(1) values",blue,1)
    output <- sprintf("Lag 2 correlation = %.3f\nLong-run ESS fraction = %.3f",a^2,(1-a)/(1+a))
    alt <- paste("Simulated trace with lag-one correlation",a)
  } else if(id=="gibbs"){
    x <- y <- 0; s <- sqrt(1-a*a); t <- seq(0,2*pi,length.out=201)
    path <- matrix(0,161,2)
    for(i in 1:80){
      x <- a*y+s*rnd[2*i-1]; path[2*i,] <- c(x,y)
      y <- a*x+s*rnd[2*i]; path[2*i+1,] <- c(x,y)
    }
    p <- frame("First coordinate","Second coordinate",c(-4,4),c(-4,4)) +
      trace_layer(2*cos(t),2*(a*cos(t)+s*sin(t)),"Two-SD contour") +
      trace_layer(path[,1],path[,2],"Gibbs path",.7) +
      dot_layer(x,y,"Last draw") +
      key(c("Two-SD contour","Gibbs path","Last draw"),c(teal,blue,rust),c(2,1,0))
    output <- sprintf("80 sweeps\nConditional SD = %.3f",s)
    alt <- "Gibbs path in blue with a dashed two-standard-deviation contour and the final draw in red."
  } else if(id=="normal"){
    m <- 1.5*a; s <- sqrt(1-a*a); x <- seq(-4,4,length.out=401)
    co <- "Conditional on first value = 1.5"
    p <- frame("Second coordinate","Density",c(-4,4),c(0,1.4)) +
      trace_layer(x,dnorm(x,m,s),co,1.4) + trace_layer(x,dnorm(x),"Marginal",1.15) +
      key(c("Marginal",co),c(teal,blue),c(2,1))
    output <- sprintf("Marginal SD = 1\nConditional mean = %.3f\nConditional SD = %.3f",m,s)
    alt <- "Marginal density dashed in green and conditional density in blue given the first value of 1.5."
  } else if(id=="ridge"){
    x <- seq(0,50,length.out=301)
    p <- frame("Penalty","Fitted coefficient",c(-1,51),c(0,2.12),seq(0,50,10),0:2) +
      trace_layer(x,20/(10+x),"Ridge estimate") + dot_layer(a,20/(10+a),"Selected penalty") +
      key(c("Ridge estimate","Selected penalty"),c(blue,rust),c(1,0))
    output <- sprintf("Coefficient = %.3f\nFraction retained = %.3f",20/(10+a),10/(10+a))
    alt <- paste("Shrinking slope with the selected penalty",a,"marked in red.")
  } else if(id=="kernel"){
    k <- function(x) exp(-.5*(x/a)^2)
    x <- seq(0,4,length.out=301)
    p <- frame("Input distance","Covariance",c(0,4),c(-.05,1.02),0:4,c(0,.5,1)) +
      trace_layer(x,k(x),"Covariance") + dot_layer(1:2,k(1:2),"Distances 1 and 2") +
      key(c("Covariance","Distances 1 and 2"),c(blue,rust),c(1,0))
    output <- sprintf("At distance 1 = %.3f\nAt distance 2 = %.3f",k(1),k(2))
    alt <- "Squared-exponential covariance in blue with distances 1 and 2 marked in red."
  }
  device <- svglite::svgstring(width=7.8,height=3.66,standalone=TRUE)
  print(p)
  svg <- device()
  dev.off()
  stopifnot(!grepl("NaN|Inf[ ,]|undefined",svg))
  list(svg=as.character(svg),output=output,alt=alt)
}
dir.create("../lectures/plots",showWarnings=FALSE)
write_bundle <- function(id){
  opts <- sliders[[id]]
  values <- round(seq(opts[[2]],opts[[3]],by=opts[[4]]),3)
  frames <- lapply(values,function(a) make_plot(id,a))
  data <- list(settings=opts, frames=frames)
  writeLines(paste0("window.stat8310Plots=window.stat8310Plots||{};window.stat8310Plots.",id,"=",
      jsonlite::toJSON(data,auto_unbox=TRUE,digits=10),";"),paste0("../lectures/plots/",id,".js"))
  length(frames)
}
ids <- names(sliders)
counts <- lapply(ids,write_bundle)
stopifnot(all(vapply(counts,is.integer,TRUE)))
print(setNames(unlist(counts),ids))
